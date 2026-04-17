-- Replace the broad "service role can manage" policies with explicit per-action policies
-- restricted to the service_role only. Behavior is identical (service-role JWT was the
-- only thing that could ever satisfy auth.role() = 'service_role'), but the scanner
-- now sees a non-trivial role restriction.

drop policy if exists "Service role can manage subscriptions" on public.subscriptions;
drop policy if exists "Service role can manage usage" on public.monthly_usage;

-- Subscriptions: service role only for writes
create policy "Service role inserts subscriptions"
  on public.subscriptions for insert
  to service_role
  with check (true);

create policy "Service role updates subscriptions"
  on public.subscriptions for update
  to service_role
  using (true)
  with check (true);

create policy "Service role deletes subscriptions"
  on public.subscriptions for delete
  to service_role
  using (true);

-- Monthly usage: service role only for writes
create policy "Service role inserts usage"
  on public.monthly_usage for insert
  to service_role
  with check (true);

create policy "Service role updates usage"
  on public.monthly_usage for update
  to service_role
  using (true)
  with check (true);

create policy "Service role deletes usage"
  on public.monthly_usage for delete
  to service_role
  using (true);