import sqlite3
conn = sqlite3.connect('nexuscare.db')
c = conn.cursor()
c.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = [r[0] for r in c.fetchall()]
print('Tables:', tables)
if 'users' in tables:
    c.execute("SELECT username, role FROM users LIMIT 10")
    print('Users:', c.fetchall())
else:
    print('No users table found - DB needs seeding')
conn.close()
