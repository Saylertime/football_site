# Football Weekly — Stats Center

MVP: FastAPI + asyncpg + адаптивный HTML/CSS/JS без внешних CDN. Работает с существующей БД postgres, без миграций.

## На VPS
1. Распаковать архив в ~/apps/football-weekly-web и перейти в каталог.
2. Узнать сеть: `docker inspect football_postgres --format '{{range $k,$v := .NetworkSettings.Networks}}{{println $k}}{{end}}'`.
3. Создать пользователя только для чтения: `docker exec -it football_postgres psql -U sayler -d postgres` и выполнить SQL:
```sql
CREATE ROLE football_web LOGIN;
\password football_web
GRANT CONNECT ON DATABASE postgres TO football_web;
GRANT USAGE ON SCHEMA public TO football_web;
GRANT SELECT (id, played_at) ON games TO football_web;
GRANT SELECT (id, name, username) ON players TO football_web;
GRANT SELECT (game_id, player_id, goals, assists, autogoals, points, overall_pts, is_reserve) ON game_player_stats TO football_web;
\q
```
4. `cp .env.example .env` и заполнить сеть и URL подключения. Пароль в URL должен быть percent-encoded; можно использовать случайный буквенно-цифровой пароль. `chmod 600 .env`.
5. `docker compose up -d --build` и `curl http://127.0.0.1:8090/api/data`.
6. Для публичного сайта настроить Nginx с HTTPS и `proxy_pass http://127.0.0.1:8090;`. До публикации согласовать публичность имен и Telegram-ников с участниками. База не публикуется наружу.

## Правила
Отмененные игры (все показатели нулевые), будущие игры и резервисты исключены. Нестандартные очки входят в сумму, но исключены из распределения мест и win rate. Зима декабрь–февраль. Профили включают только игроков с играми в выбранном периоде. Публичный API отдает только игровую статистику и публичные имена/ники, не финансовые данные. Исторические записи с ненулевыми показателями считаются состоявшимися; неполностью внесенные результаты неотличимы от завершенных без отдельного статуса.

MVP не включает Wrapped, расширенные серии, произвольные даты и аналитику регистрации. Реальная БД не проверялась из среды разработки.
