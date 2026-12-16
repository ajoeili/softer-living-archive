create or replace function is_staff()
    returns boolean
    language sql
    stable
    security definer
    set search_path = ''
as
$$
select exists (select 1
               from public.staff
               where user_id = auth.uid()
                 and approved);
$$;

create or replace function check_in(p_code text)
    returns setof public.events
    language sql
    security definer
    set search_path = ''
as
$$
insert into public.check_ins (user_id, event_id)
select auth.uid(), id
from public.events
where code = upper(trim(p_code))
on conflict do nothing;

select *
from public.events
where code = upper(trim(p_code));
$$;

revoke execute on function check_in(text) from public, anon;
grant
    execute
    on
    function
    check_in
    (text) to authenticated;

create or replace function archive_photos()
returns table (
    id uuid,
    storage_path text,
    caption text,
    created_at timestamptz,
    is_mine boolean,
    event_name text,
    event_date date
)
language sql
stable
security definer
set search_path = ''
as $$
    select p.id, p.storage_path, p.caption, p.created_at,
    p.user_id = auth.uid(),
    e.name, e.event_date
from public.photos p
join public.events e on e.id = p.event_id
where public.is_staff()
    or p.user_id = auth.uid()
    or exists (
        select 1 from public.responses r
        where r.user_id = auth.uid() and r.completed
)
order by e.event_date desc, p.created_at desc;
$$;

revoke execute on function archive_photos() from public, anon;
grant execute on function archive_photos() to authenticated;