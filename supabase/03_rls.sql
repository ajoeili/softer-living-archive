create policy "signed-in users can read questions" on questions
    for
    select to authenticated
    using (true);

create policy "users can read own row, staff can read all rows" on staff
    for
    select
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));

create policy "staff can update staff rows" on staff
    for
    update
    to authenticated
    using ((select is_staff()))
    with check ((select is_staff()));

create policy "users can apply for staff access" on staff
    for insert
    to authenticated
    with check (user_id = auth.uid() and approved = false);

create policy "staff can delete staff rows" on staff
    for delete
    to authenticated
    using ((select is_staff()));

create policy "staff or checked-in users can read events" on events
    for
    select
    to authenticated
    using ((select is_staff()) or exists (select 1
                                          from check_ins
                                          where check_ins.event_id = events.id
                                            and check_ins.user_id = auth.uid()));

create policy "staff can create events" on events
    for insert
    to authenticated
    with check ((select is_staff()));

create policy "staff can update events" on events
    for
    update
    to authenticated
    using ((select is_staff()))
    with check ((select is_staff()));

create policy "staff can delete events" on events
    for delete
    to authenticated
    using ((select is_staff()));

create policy "users can read own check-ins, staff can read all" on check_ins
    for
    select
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));

create policy "users read own responses, staff read all" on responses
    for
    select
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));

create policy "users can start a response for an open event" on responses
    for insert
    to authenticated
    with check (
    user_id = auth.uid()
        and completed = false
        and exists (select 1
                    from events
                    where events.id = event_id
                      and events.closes_at > now())
    );

create policy "users can complete their own response" on responses
    for
    update
    to authenticated
    using (user_id = auth.uid() and completed = false)
    with check (user_id = auth.uid());

create policy "users read own answers, staff read all" on answers
    for
    select
    to authenticated
    using (
    (select is_staff())
        or exists (select 1
                   from responses
                   where responses.id = answers.response_id
                     and responses.user_id = auth.uid())
    );

create policy "users can add answers to their own open response" on answers
    for insert
    to authenticated
    with check (
    exists (select 1
            from responses
            where responses.id = response_id
              and responses.user_id = auth.uid()
              and responses.completed = false)
    );

create policy "archive is open to staff and users who answered a survey" on photos
    for
    select
    to authenticated
    using (
    (select is_staff())
        or user_id = auth.uid()
        or exists (select 1
                   from responses
                   where responses.user_id = auth.uid()
                     and responses.completed = true)
    );

create policy "checked-in users can add their own photos with consent" on photos
    for insert
    to authenticated
    with check (
    user_id = auth.uid()
        and consent = true
        and exists (select 1
                    from check_ins
                    where check_ins.event_id = photos.event_id
                      and check_ins.user_id = auth.uid())
    );

create policy "users can edit their own photos, staff can edit all photos" on photos
    for
    update
    to authenticated
    using (user_id = auth.uid() or (select is_staff()))
    with check (user_id = auth.uid() or (select is_staff()));

create policy "users can delete their own photos, staff can delete all photos" on photos
    for delete
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));

