# Run this file in isolation; python3 db-query.py.

import sqlite3
import os.path

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
db_path = os.path.join(BASE_DIR, "database.sqlite")
con = sqlite3.connect(db_path)
cur = con.cursor()

count = 0
for row in cur.execute(
    '''
    SELECT COUNT(*) as count, MIN(createdAt)
    FROM telemetry
    WHERE eventType = 'runtimeResources'
    GROUP BY sessionId
    ORDER BY createdAt 
    ;'''):
        count += 1
        print(row)
print("total count: ", count)

# Be sure to close the connection
con.close()