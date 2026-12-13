create table events
(
    id          uuid primary key     default gen_random_uuid(),
    name        text        not null,
    description text,
    event_date  date        not null,
    code        text        not null unique,
    closes_at   timestamptz not null,
    created_at  timestamptz not null default now()
);

create table staff
(
    user_id    uuid primary key     default auth.uid() references auth.users (id) on delete cascade,
    email      text        not null unique,
    approved   boolean     not null default false,
    created_at timestamptz not null default now()
);

create table questions
(
    id            integer primary key generated always as identity,
    display_order integer not null unique,
    question_text text    not null,
    category      text    not null,
    kind          text    not null check ( kind in ('extent', 'likelihood', 'text') ),
    required      boolean not null default true
);

create table check_ins
(
    user_id       uuid                 default auth.uid() references auth.users (id) on delete cascade,
    event_id      uuid references events (id) on delete cascade,
    checked_in_at timestamptz not null default now(),
    primary key (user_id, event_id)
);

create table responses
(
    id         uuid primary key     default gen_random_uuid(),
    event_id   uuid        not null references events (id),
    user_id    uuid                 default auth.uid() references auth.users (id) on delete set null,
    completed  boolean     not null default false,
    created_at timestamptz not null default now(),
    unique (event_id, user_id)
);

create table answers
(
    id          uuid primary key default gen_random_uuid(),
    response_id uuid    not null references responses (id) on delete cascade,
    question_id integer not null references questions (id),
    rating      integer check (rating between 1 and 5),
    comment     text,
    unique (response_id, question_id),
    check (rating is not null or comment is not null)
);

create table photos
(
    id           uuid primary key     default gen_random_uuid(),
    event_id     uuid        not null references events (id),
    user_id      uuid                 default auth.uid() references auth.users (id) on delete set null,
    storage_path text        not null unique,
    caption      text,
    consent      boolean     not null,
    created_at   timestamptz not null default now(),
    check (consent = true)
);

alter table events
    enable row level security;
alter table staff
    enable row level security;
alter table questions
    enable row level security;
alter table check_ins
    enable row level security;
alter table responses
    enable row level security;
alter table answers
    enable row level security;
alter table photos
    enable row level security;