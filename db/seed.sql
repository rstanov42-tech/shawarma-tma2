insert into categories (name, sort) values
  ('Шаверма', 1),
  ('Напитки', 2),
  ('Соусы', 3);

insert into menu_items
  (category_id, name, description, photo_url, price, is_available, sort)
values
  ((select id from categories where name = 'Шаверма'), 'Шаверма с курицей',
   'Курица, помидоры, огурцы, капуста, чесночный соус', '', 320, true, 1),
  ((select id from categories where name = 'Шаверма'), 'Шаверма с говядиной',
   'Говядина, помидоры, огурцы, капуста, острый соус', '', 420, true, 2),
  ((select id from categories where name = 'Шаверма'), 'Шаверма сырная',
   'Курица, сыр, помидоры, соус', '', 370, false, 3),
  ((select id from categories where name = 'Напитки'), 'Кола 0.5',
   'Холодный газированный напиток', '', 120, true, 1),
  ((select id from categories where name = 'Напитки'), 'Морс клюквенный',
   'Домашний морс 0.4 л', '', 150, true, 2),
  ((select id from categories where name = 'Соусы'), 'Чесночный соус',
   'Порция 50 г', '', 50, true, 1);