alter table if exists startups
  add column if not exists user_type text not null default 'startup'
  check (user_type in ('startup', 'incubator', 'small_business'));

alter table if exists reports
  add column if not exists user_type text not null default 'startup'
  check (user_type in ('startup', 'incubator', 'small_business'));
