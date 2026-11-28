-- KooperationsTool, Skript 6: Checkliste merkt sich, wer abgehakt hat.
-- Abhaken schreibt eine Chat-Nachricht. Den Haken entfernen darf nur, wer ihn gesetzt hat.
alter table public.checklist_items
  add column if not exists done_by uuid references public.profiles(id) on delete set null,
  add column if not exists done_at timestamptz;

create or replace function public.checklist_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.done and not old.done then
    new.done_by := auth.uid();
    new.done_at := now();
    insert into public.messages (project_id, user_id, body)
    values (new.project_id, auth.uid(), 'hat in der Checkliste „' || new.text || '“ abgehakt.');
  elsif old.done and not new.done then
    if old.done_by is distinct from auth.uid() then
      raise exception 'Den Haken darf nur entfernen, wer ihn gesetzt hat.';
    end if;
    new.done_by := null;
    new.done_at := null;
  elsif new.done and old.done then
    new.done_by := old.done_by;
    new.done_at := old.done_at;
  end if;
  return new;
end $$;
drop trigger if exists checklist_guard on public.checklist_items;
create trigger checklist_guard before update on public.checklist_items
  for each row execute function public.checklist_guard();
