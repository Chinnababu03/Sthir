-- =============================================================================
-- Sanctuary <-> Finora Read-Only KPI Bridge (ZERO changes to public schema)
-- =============================================================================
-- Purpose:
--   Finora (`public.*`) uses Supabase Auth UUIDs (`auth.uid()`).
--   Sanctuary (`sanctuary.*`) uses Clerk Third-Party Auth text `sub` claims.
--   This bridge lets an EXPLICITLY admin-linked Clerk user read ONLY
--   aggregated KPI numbers from their own Finora rows — zero raw transactions,
--   zero folio/account/card numbers, zero PII, zero client write access.
--
-- Calculation Notes (v2):
--   - Cashflow: Income minus Card/Tx EXPENSE rows minus FIXED & DEBT paid bills
--     (excludes CREDIT_CARD and CC_REFERENCE bill payments from outflow so card
--     swipes are never double-counted).
--   - Monthly Bills card: excludes CC_REFERENCE reference items.
--   - Net Worth: reads latest `net_worth_snapshots` row if present; otherwise
--     computes a live rollup:
--       Assets      = assets.current_value + latest investment_snapshots.current_value
--                     + EPF/PPF base_balance
--       Liabilities = loans.outstanding_balance + liabilities.current_balance
--                     + estimate_debts.total_debt + estimate_credit_cards.total_outstanding
-- =============================================================================

create table if not exists sanctuary.finora_links (
  clerk_user_id  text primary key,
  finora_user_id uuid not null,
  created_at     timestamptz not null default now()
);

alter table sanctuary.finora_links enable row level security;

revoke all on table sanctuary.finora_links from public, anon, authenticated;
grant select on table sanctuary.finora_links to authenticated;

drop policy if exists "finora_links_select_own" on sanctuary.finora_links;
create policy "finora_links_select_own"
  on sanctuary.finora_links
  for select
  to authenticated
  using (clerk_user_id = (select auth.jwt()->>'sub'));

drop policy if exists "finora_links_clerk_issuer" on sanctuary.finora_links;
create policy "finora_links_clerk_issuer"
  on sanctuary.finora_links
  as restrictive
  for all
  to authenticated
  using ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev')
  with check ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev');

create or replace function sanctuary.get_finora_kpis(target_month text)
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
declare
  v_sub            text := auth.jwt()->>'sub';
  v_iss            text := auth.jwt()->>'iss';
  v_finora_uid     uuid;
  v_month          text := btrim(coalesce(target_month, ''));
  v_income_exp     numeric := 0;
  v_income_rec     numeric := 0;
  v_income_tx      numeric := 0;
  v_income_eff     numeric := 0;
  v_tx_expense     numeric := 0;
  v_cc_spend       numeric := 0;
  v_debit_spend    numeric := 0;
  v_bills_tot      numeric := 0;
  v_bills_paid     numeric := 0;
  v_fixed_paid     numeric := 0;
  v_bills_cnt      int := 0;
  v_bills_pcnt     int := 0;
  v_bills_scnt     int := 0;
  v_left           numeric := 0;
  v_save_rate      numeric := 0;
  v_nw_date        date;
  v_nw_source      text := 'live';
  v_nw_assets      numeric := 0;
  v_nw_liabs       numeric := 0;
  v_nw_val         numeric := 0;
  v_assets_tbl     numeric := 0;
  v_liquid         numeric := 0;
  v_inv_date       date;
  v_inv_in         numeric := 0;
  v_inv_cur        numeric := 0;
  v_inv_pl         numeric := 0;
  v_inv_pl_pct     numeric := 0;
  v_inv_xirr       numeric := 0;
  v_inv_cnt        int := 0;
  v_loan_out       numeric := 0;
  v_liab_other     numeric := 0;
  v_est_debt_tot   numeric := 0;
  v_emi_month      numeric := 0;
  v_emi_rem        int := 0;
  v_loan_cnt       int := 0;
  v_card_limit     numeric := 0;
  v_card_bill      numeric := 0;
  v_card_est_out   numeric := 0;
  v_card_out       numeric := 0;
  v_card_cnt       int := 0;
  v_card_util      numeric := 0;
  v_est_id         uuid;
  v_epf_ppf        numeric := 0;
  v_ins_cover      numeric := 0;
  v_ann_prem       numeric := 0;
  v_pol_cnt        int := 0;
  v_goals_cnt      int := 0;
  v_goals_tgt      numeric := 0;
  v_goals_saved    numeric := 0;
  v_sink_tgt       numeric := 0;
  v_sink_saved     numeric := 0;
  v_categories     jsonb := '[]'::jsonb;
begin
  if v_sub is null or v_iss is distinct from 'https://enjoyed-mink-8728.clerk.accounts.dev' then
    return jsonb_build_object('linked', false);
  end if;

  if v_month !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'Invalid target_month format (expected YYYY-MM)';
  end if;

  select fl.finora_user_id
    into v_finora_uid
    from sanctuary.finora_links fl
   where fl.clerk_user_id = v_sub;

  if v_finora_uid is null then
    return jsonb_build_object('linked', false);
  end if;

  select
    coalesce(sum(mi.expected_amount), 0),
    coalesce(sum(mi.received_amount), 0)
    into v_income_exp, v_income_rec
    from public.monthly_incomes mi
   where mi.user_id = v_finora_uid
     and mi.month = v_month;

  select
    coalesce(sum(case when t.type = 'INCOME' then t.amount else 0 end), 0),
    coalesce(sum(case when t.type = 'EXPENSE' then t.amount else 0 end), 0),
    coalesce(sum(case when t.type = 'EXPENSE' and lower(coalesce(acc.account_type, '')) = 'credit_card' then t.amount else 0 end), 0),
    coalesce(sum(case when t.type = 'EXPENSE' and lower(coalesce(acc.account_type, '')) <> 'credit_card' then t.amount else 0 end), 0)
    into v_income_tx, v_tx_expense, v_cc_spend, v_debit_spend
    from public.transactions t
    left join lateral (
      select a.account_type
      from public.accounts a
      where a.user_id = v_finora_uid
        and (
          lower(btrim(a.name)) = lower(btrim(coalesce(t.account, '')))
          or (nullif(btrim(a.ledger_alias), '') is not null and lower(btrim(a.ledger_alias)) = lower(btrim(coalesce(t.account, ''))))
        )
      limit 1
    ) acc on true
   where t.user_id = v_finora_uid
     and (
       t.billing_month = v_month
       or (t.billing_month is null and to_char(t.txn_date, 'YYYY-MM') = v_month)
     );

  select
    count(*) filter (where upper(coalesce(bp.bill_group, '')) <> 'CC_REFERENCE')::int,
    count(*) filter (where upper(coalesce(bp.bill_group, '')) <> 'CC_REFERENCE' and (coalesce(bp.is_paid, false) or upper(coalesce(bp.status, '')) = 'PAID'))::int,
    count(*) filter (where upper(coalesce(bp.bill_group, '')) <> 'CC_REFERENCE' and upper(coalesce(bp.status, '')) = 'SKIPPED')::int,
    coalesce(sum(bp.amount) filter (where upper(coalesce(bp.bill_group, '')) <> 'CC_REFERENCE' and upper(coalesce(bp.status, '')) <> 'SKIPPED'), 0),
    coalesce(
      sum(
        case
          when upper(coalesce(bp.bill_group, '')) <> 'CC_REFERENCE'
               and (coalesce(bp.is_paid, false) or upper(coalesce(bp.status, '')) = 'PAID')
            then coalesce(nullif(bp.paid_amount, 0), bp.amount, 0)
          else 0
        end
      ),
      0
    ),
    coalesce(
      sum(
        case
          when upper(coalesce(bp.bill_group, '')) in ('FIXED', 'DEBT')
               and (coalesce(bp.is_paid, false) or upper(coalesce(bp.status, '')) = 'PAID')
            then coalesce(nullif(bp.paid_amount, 0), bp.amount, 0)
          else 0
        end
      ),
      0
    )
    into v_bills_cnt, v_bills_pcnt, v_bills_scnt, v_bills_tot, v_bills_paid, v_fixed_paid
    from public.estimate_bill_payments bp
   where bp.user_id = v_finora_uid
     and bp.month = v_month;

  v_income_eff := case
    when v_income_rec > 0 then v_income_rec
    when v_income_exp > 0 then v_income_exp
    else v_income_tx
  end;
  -- True cashflow with zero double-counting:
  -- Bank/debit transactions already capture rent, loans, debt repayments, and paid CC bills.
  if v_debit_spend > 0 then
    v_left := v_income_eff - v_debit_spend;
  else
    v_left := v_income_eff - v_cc_spend - v_fixed_paid;
  end if;
  v_save_rate := case
    when v_income_eff > 0 then round((v_left / v_income_eff) * 100, 1)
    else 0
  end;

  select
    coalesce(sum(a.current_value), 0),
    coalesce(sum(a.current_value) filter (where lower(coalesce(a.liquidity_bucket, '')) = 'liquid'), 0)
    into v_assets_tbl, v_liquid
    from public.assets a
   where a.user_id = v_finora_uid;

  select ins.as_of_date,
         coalesce(ins.total_invested, 0),
         coalesce(ins.current_value, 0),
         coalesce(ins.profit_loss, 0),
         coalesce(ins.profit_loss_pct, 0),
         coalesce(ins.xirr_pct, 0),
         (select count(*)::int from public.investment_holdings ih where ih.snapshot_id = ins.id and ih.user_id = v_finora_uid)
    into v_inv_date, v_inv_in, v_inv_cur, v_inv_pl, v_inv_pl_pct, v_inv_xirr, v_inv_cnt
    from public.investment_snapshots ins
   where ins.user_id = v_finora_uid
   order by ins.as_of_date desc, ins.created_at desc
   limit 1;

  select
    count(*)::int,
    coalesce(sum(sp.base_balance) filter (where upper(coalesce(sp.policy_type, '')) in ('EPF', 'PPF')), 0),
    coalesce(sum(sp.cover_amount) filter (where upper(coalesce(sp.policy_type, '')) in ('TERM_INSURANCE', 'HEALTH_INSURANCE')), 0),
    coalesce(sum(sp.premium_amount), 0)
    into v_pol_cnt, v_epf_ppf, v_ins_cover, v_ann_prem
    from public.savings_policies sp
   where sp.user_id = v_finora_uid;

  select
    count(*)::int,
    coalesce(sum(l.outstanding_balance), 0),
    coalesce(sum(l.emi_amount), 0),
    coalesce(sum(greatest(coalesce(l.total_emis, 0) - coalesce(l.paid_emis, 0), 0)), 0)::int
    into v_loan_cnt, v_loan_out, v_emi_month, v_emi_rem
    from public.loans l
   where l.user_id = v_finora_uid;

  select coalesce(sum(lb.current_balance), 0)
    into v_liab_other
    from public.liabilities lb
   where lb.user_id = v_finora_uid;

  select me.id
    into v_est_id
    from public.monthly_estimates me
   where me.user_id = v_finora_uid
     and me.month <= v_month
   order by me.month desc, me.created_at desc
   limit 1;

  if v_est_id is not null then
    select
      coalesce(sum(ecc.current_bill), 0),
      coalesce(sum(ecc.total_outstanding), 0)
      into v_card_bill, v_card_est_out
      from public.estimate_credit_cards ecc
     where ecc.user_id = v_finora_uid
       and ecc.estimate_id = v_est_id;

    select coalesce(sum(ed.total_debt), 0)
      into v_est_debt_tot
      from public.estimate_debts ed
     where ed.user_id = v_finora_uid
       and ed.estimate_id = v_est_id;
  end if;

  select coalesce(sum(grp_limit), 0), coalesce(sum(grp_cards), 0)::int
    into v_card_limit, v_card_cnt
    from (
      select
        case
          when bool_or(nullif(btrim(a.shared_limit_group), '') is not null)
            then max(coalesce(a.credit_limit, 0))
          else sum(coalesce(a.credit_limit, 0))
        end as grp_limit,
        count(*) as grp_cards
      from public.accounts a
      where a.user_id = v_finora_uid
        and lower(coalesce(a.account_type, '')) = 'credit_card'
      group by coalesce(nullif(btrim(a.shared_limit_group), ''), a.id::text)
    ) cc_limits;

  v_card_out := greatest(v_card_est_out, v_cc_spend);
  v_card_util := case
    when v_card_limit > 0 then round((v_card_out / v_card_limit) * 100, 1)
    else 0
  end;

  select nw.snapshot_date, coalesce(nw.total_assets, 0), coalesce(nw.total_liabilities, 0), coalesce(nw.net_worth, 0)
    into v_nw_date, v_nw_assets, v_nw_liabs, v_nw_val
    from public.net_worth_snapshots nw
   where nw.user_id = v_finora_uid
   order by nw.snapshot_date desc
   limit 1;

  if v_nw_date is not null then
    v_nw_source := 'snapshot';
  else
    v_nw_source := 'live';
    v_nw_assets := v_assets_tbl + v_inv_cur + v_epf_ppf;
    v_nw_liabs  := v_loan_out + v_liab_other + v_est_debt_tot + v_card_out;
    v_nw_val    := v_nw_assets - v_nw_liabs;
  end if;

  select count(*)::int, coalesce(sum(g.target_amount), 0)
    into v_goals_cnt, v_goals_tgt
    from public.goals g
   where g.user_id = v_finora_uid
     and lower(coalesce(g.status, 'active')) = 'active';

  select coalesce(
    sum(
      case
        when upper(coalesce(gm.movement_type, '')) in ('WITHDRAW', 'WITHDRAWAL', 'DEBIT')
          then -abs(coalesce(gm.amount, 0))
        when coalesce(gm.is_positive_adjustment, true) = false
          then -abs(coalesce(gm.amount, 0))
        else coalesce(gm.amount, 0)
      end
    ),
    0
  )
    into v_goals_saved
    from public.goal_movements gm
    join public.goals g on g.id = gm.goal_id and g.user_id = v_finora_uid
   where gm.user_id = v_finora_uid
     and lower(coalesce(g.status, 'active')) = 'active';

  select coalesce(sum(sf.annual_target), 0), coalesce(sum(sf.saved_so_far), 0)
    into v_sink_tgt, v_sink_saved
    from public.sinking_funds sf
   where sf.user_id = v_finora_uid;

  select coalesce(jsonb_agg(row_obj order by spent desc), '[]'::jsonb)
    into v_categories
    from (
      select jsonb_build_object(
        'category', s.category,
        'spent', s.spent,
        'budgetLimit', coalesce(cb.monthly_limit, 0)
      ) as row_obj,
      s.spent
      from (
        select
          coalesce(nullif(btrim(t.category), ''), 'Other') as category,
          sum(coalesce(t.amount, 0)) as spent
        from public.transactions t
        where t.user_id = v_finora_uid
          and t.type = 'EXPENSE'
          and (
            t.billing_month = v_month
            or (t.billing_month is null and to_char(t.txn_date, 'YYYY-MM') = v_month)
          )
        group by coalesce(nullif(btrim(t.category), ''), 'Other')
        order by spent desc
        limit 7
      ) s
      left join public.category_budgets cb
        on cb.user_id = v_finora_uid
       and lower(cb.category) = lower(s.category)
    ) ranked;

  return jsonb_build_object(
    'linked', true,
    'month', v_month,
    'cashflow', jsonb_build_object(
      'incomeExpected', v_income_exp,
      'incomeReceived', v_income_rec,
      'incomeEffective', v_income_eff,
      'txExpenses', v_tx_expense,
      'creditCardSpend', v_cc_spend,
      'debitCardSpend', v_debit_spend,
      'billsPaid', v_fixed_paid,
      'leftThisMonth', v_left,
      'savingsRatePct', v_save_rate
    ),
    'netWorth', jsonb_build_object(
      'source', v_nw_source,
      'snapshotDate', v_nw_date,
      'totalAssets', v_nw_assets,
      'totalLiabilities', v_nw_liabs,
      'netWorth', v_nw_val,
      'liquidAssets', v_liquid
    ),
    'bills', jsonb_build_object(
      'totalCount', v_bills_cnt,
      'paidCount', v_bills_pcnt,
      'skippedCount', v_bills_scnt,
      'pendingCount', greatest(v_bills_cnt - v_bills_pcnt - v_bills_scnt, 0),
      'totalAmount', v_bills_tot,
      'paidAmount', v_bills_paid,
      'remainingAmount', greatest(v_bills_tot - v_bills_paid, 0)
    ),
    'investments', jsonb_build_object(
      'asOfDate', v_inv_date,
      'totalInvested', v_inv_in,
      'currentValue', v_inv_cur,
      'profitLoss', v_inv_pl,
      'profitLossPct', v_inv_pl_pct,
      'xirrPct', v_inv_xirr,
      'holdingsCount', v_inv_cnt
    ),
    'debt', jsonb_build_object(
      'activeLoansCount', v_loan_cnt,
      'totalLoanOutstanding', v_loan_out,
      'otherLiabilities', v_liab_other + v_est_debt_tot,
      'monthlyEmiTotal', v_emi_month,
      'remainingEmis', v_emi_rem
    ),
    'cards', jsonb_build_object(
      'cardCount', v_card_cnt,
      'totalLimit', v_card_limit,
      'currentBill', v_card_bill,
      'estimateOutstanding', v_card_est_out,
      'monthSpend', v_cc_spend,
      'totalOutstanding', v_card_out,
      'utilizationPct', v_card_util
    ),
    'policies', jsonb_build_object(
      'policyCount', v_pol_cnt,
      'epfPpfBalance', v_epf_ppf,
      'insuranceCover', v_ins_cover,
      'annualPremiums', v_ann_prem
    ),
    'goals', jsonb_build_object(
      'activeCount', v_goals_cnt,
      'goalsTarget', v_goals_tgt,
      'goalsSaved', v_goals_saved,
      'sinkingTarget', v_sink_tgt,
      'sinkingSaved', v_sink_saved
    ),
    'categories', v_categories
  );
end;
$$;

revoke all on function sanctuary.get_finora_kpis(text) from public, anon;
grant execute on function sanctuary.get_finora_kpis(text) to authenticated;
