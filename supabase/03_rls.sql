
-- ---------- questions ----------
-- Everyone signed in can read the questions. No one can change them from the app,
-- because changing a question would change the meaning of answers already given.

create policy "signed-in users can read questions" on questions
    for select
    to authenticated
    using (true);


-- ---------- staff ----------
-- Anyone can apply for staff access, but only approved staff can approve others.

create policy "users can read own row, staff can read all rows" on staff
    for select
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));

-- approved = false: no one can approve themselves
create policy "users can apply for staff access" on staff
    for insert
    to authenticated
    with check (user_id = auth.uid() and approved = false);

create policy "staff can update staff rows" on staff
    for update
    to authenticated
    using ((select is_staff()))
    with check ((select is_staff()));

create policy "staff can delete staff rows" on staff
    for delete
    to authenticated
    using ((select is_staff()));


-- ---------- events ----------
-- Participants only see the events they have checked in to, so the event codes stay secret.
-- (Checking in with a code happens through the check_in() function.)

create policy "staff or checked-in users can read events" on events
    for select
    to authenticated
    using (
    (select is_staff())
        or exists (
        select 1 from check_ins
        where check_ins.event_id = events.id
          and check_ins.user_id = auth.uid()
    )
    );

create policy "staff can create events" on events
    for insert
    to authenticated
    with check ((select is_staff()));

create policy "staff can update events" on events
    for update
    to authenticated
    using ((select is_staff()))
    with check ((select is_staff()));

-- Events with answers or photos can't be deleted anyway (foreign keys without cascade)
create policy "staff can delete events" on events
    for delete
    to authenticated
    using ((select is_staff()));


-- ---------- check_ins ----------
-- No insert rule: check-ins are only created through the check_in() function.

create policy "users can read own check-ins, staff can read all" on check_ins
    for select
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));


-- ---------- responses ----------
-- A response is one person's whole survey for one event.
-- It starts as not completed, and is locked once completed is set to true.

create policy "users read own responses, staff read all" on responses
    for select
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));

-- Reading from events here is itself limited by the events rule above,
-- so the user must also have checked in to the event.
create policy "users can start a response for an open event" on responses
    for insert
    to authenticated
    with check (
    user_id = auth.uid()
        and completed = false
        and exists (
        select 1 from events
        where events.id = event_id
          and events.closes_at > now()
    )
    );

create policy "users can complete their own response" on responses
    for update
    to authenticated
    using (user_id = auth.uid() and completed = false)
    with check (user_id = auth.uid());


-- ---------- answers ----------
-- answers has no user_id, so the rules look up the response it belongs to.

create policy "users read own answers, staff read all" on answers
    for select
    to authenticated
    using (
    (select is_staff())
        or exists (
        select 1 from responses
        where responses.id = answers.response_id
          and responses.user_id = auth.uid()
    )
    );

-- Answers can only be added while the response is not completed
create policy "users can add answers to their own open response" on answers
    for insert
    to authenticated
    with check (
    exists (
        select 1 from responses
        where responses.id = response_id
          and responses.user_id = auth.uid()
          and responses.completed = false
    )
    );


-- ---------- photos ----------
-- Completing any survey unlocks the whole photo archive.

create policy "archive is open to staff and users who answered a survey" on photos
    for select
    to authenticated
    using (
    (select is_staff())
        or user_id = auth.uid()
        or exists (
        select 1 from responses
        where responses.user_id = auth.uid()
          and responses.completed = true
    )
    );

-- Only to events you have checked in to, and only with consent
create policy "checked-in users can add their own photos with consent" on photos
    for insert
    to authenticated
    with check (
    user_id = auth.uid()
        and consent = true
        and exists (
        select 1 from check_ins
        where check_ins.event_id = photos.event_id
          and check_ins.user_id = auth.uid()
    )
    );

-- Owners can edit their own photos, staff can moderate all of them
create policy "users can edit their own photos, staff can edit all photos" on photos
    for update
    to authenticated
    using (user_id = auth.uid() or (select is_staff()))
    with check (user_id = auth.uid() or (select is_staff()));

create policy "users can delete their own photos, staff can delete all photos" on photos
    for delete
    to authenticated
    using (user_id = auth.uid() or (select is_staff()));