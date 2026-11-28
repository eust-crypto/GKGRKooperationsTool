-- Abhaken in Checklisten schreibt keine Chat-Nachricht mehr (Haken, Person und Zeit stehen direkt an der Liste)
create or replace function public.checklist_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.list_id is not null then new.list_id := old.list_id; end if;
  new.project_id := old.project_id;
  if new.done and not old.done then
    new.done_by := auth.uid();
    new.done_at := now();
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
