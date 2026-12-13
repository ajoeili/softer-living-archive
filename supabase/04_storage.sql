insert into storage.buckets (id, name, public)
values ('photos', 'photos', false);

create policy "archive members can view photo files" on storage.objects
    for
    select
    to authenticated
    using (
    bucket_id = 'photos'
        and (
        (select public.is_staff())
            or (storage.foldername(name))[2] = auth.uid()::text
            or exists (select 1
                       from public.responses
                       where responses.user_id = auth.uid()
                         and responses.completed = true)
        )
    );

create policy "checked-in users can upload to their own folder" on storage.objects
    for
    insert
    to authenticated
    with check (
    bucket_id = 'photos'
        and (storage.foldername(name))[2] = auth.uid()::text
        and exists (select 1
                    from public.check_ins
                    where check_ins.event_id::text = (storage.foldername(name))[1]
                      and check_ins.user_id = auth.uid())
    );

create policy "users can delete their own files, staff can delete all files" on storage.objects
    for
    delete
    to authenticated
    using (
    bucket_id = 'photos'
        and (
        (storage.foldername(name))[2] = auth.uid()::text
            or (select public.is_staff())
        )
    );

