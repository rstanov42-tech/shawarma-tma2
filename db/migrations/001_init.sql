create table categories (
  id        serial primary key,
  name      text not null,
  sort      int not null default 0,
  is_hidden boolean not null default false
);

create table menu_items (
  id           serial primary key,
  category_id  int not null references categories(id),
  name         text not null,
  description  text not null default '',
  photo_url    text not null default '',
  price        int not null check (price >= 0),
  is_available boolean not null default true,
  is_hidden    boolean not null default false,
  sort         int not null default 0
);

create table orders (
  id            serial primary key,
  tg_user_id    bigint not null,
  customer_name text not null,
  phone         text not null,
  delivery_type text not null check (delivery_type in ('delivery', 'pickup')),
  address       text,
  comment       text not null default '',
  status        text not null default 'new'
                check (status in ('new', 'accepted', 'cooking', 'delivering', 'done', 'cancelled')),
  total         int not null,
  notify_error  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index orders_user_idx on orders (tg_user_id);
create index orders_status_idx on orders (status);

create table order_items (
  id       serial primary key,
  order_id int not null references orders(id) on delete cascade,
  item_id  int not null references menu_items(id),
  name     text not null,
  price    int not null,
  qty      int not null check (qty > 0)
);

create index order_items_order_idx on order_items (order_id);