-- 0008_help_journey.sql
-- The Help journey: people choose what to share with a professional, can pause
-- a chat, and can delete it for both sides.

alter table public.help_requests
  -- Extra details the person switched on, exactly as the professional sees them.
  add column shared text[] not null default '{}' check (cardinality(shared) <= 5),
  add column paused boolean not null default false;
grant insert (shared) on public.help_requests to authenticated;

-- Ending a chat removes it, and its messages, for everyone.
create policy help_requests_delete_own on public.help_requests for delete to authenticated
  using (user_id = (select auth.uid()));
grant delete on public.help_requests to authenticated;

-- A function, not an update right, so the owner can never touch the status.
create function public.set_help_paused(p_request_id uuid, p_paused boolean)
returns void
language sql security definer set search_path = ''
as $$
  update public.help_requests set paused = p_paused
  where id = p_request_id and user_id = (select auth.uid());
$$;
revoke execute on function public.set_help_paused(uuid, boolean) from public, anon;
grant execute on function public.set_help_paused(uuid, boolean) to authenticated;

-- While a chat is paused, nothing new can arrive in it.
create function private.help_messages_respect_pause()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.sender = 'staff'
     and exists (select 1 from public.help_requests r where r.id = new.request_id and r.paused) then
    raise exception 'paused';
  end if;
  return new;
end;
$$;
-- Runs after help_messages_before_insert (triggers fire in name order), once the sender is known.
create trigger help_messages_pause_check
  before insert on public.help_messages
  for each row execute function private.help_messages_respect_pause();

-- Shorter stand-in names. They are still placeholders and still marked as samples.
update public.professionals as p set name = n.new_name
from (values
  ('Dr. Sample Therapist One', 'Dr. Aditi S.'),
  ('Ms. Sample Therapist Two', 'Kiran M.'),
  ('Sample Intimacy Coach One', 'Rhea D.'),
  ('Sample Intimacy Coach Two', 'Sam P.'),
  ('Adv. Sample Legal Advisor One', 'Adv. Dev K.'),
  ('Adv. Sample Legal Advisor Two', 'Adv. Nisha R.')
) as n (old_name, new_name)
where p.name = n.old_name and p.placeholder;
