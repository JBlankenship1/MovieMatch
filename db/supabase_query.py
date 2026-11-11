# Queries Supabase tables and returns rows as dictionaries.
# To grab: from supabase_query import query_table


"""
Ex:
    from db.supabase_query import query_table

    data, error = query_table(
        table="movies",
        columns=["id", "title", "vote_average"],
        filters="vote_average > 7.5 AND original_language = 'en'",
    )

    if error:
        print("Query failed:", error)
    else:
        for row in data:
            print(row)
"""

import os
import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv()

def _get_connection():
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        raise ValueError(
            "DATABASE_URL is missing from .env "
        )
    return psycopg2.connect(db_url, connect_timeout=10)


"""
    Fetch rows from a Supabase table.

    Parameters ->
    table : str
        Name of the table to query (e.g. ``"movies"``).
    columns : list[str] | None
        Columns to return.  ``None`` or ``["*"]`` returns all columns.
    filters : str | None
        Raw SQL WHERE clause **without** the ``WHERE`` keyword.
        Example: ``"vote_average > 7.5 AND original_language = 'en'"``
        Pass ``None`` to return all rows.

    Returns ->
    data : list[dict]
        List of rows, each represented as a ``{column: value}`` dict.
        Empty list on failure.
    error : str | None
        Human-readable error message on failure, ``None`` on success.
"""

def query_table(
    table: str,
    columns: list[str] | None = None,
    filters: str | None = None,
) -> tuple[list[dict], str | None]:
    
    # Build SELECT clause
    if not columns or columns == ["*"]:
        select_clause = "*"
    else:
        # Quote each identifier to handle reserved words / mixed case
        select_clause = ", ".join(f'"{col}"' for col in columns)

    # Build query
    sql = f'SELECT {select_clause} FROM "{table}"'
    if filters:
        sql += f" WHERE {filters}"
    sql += ";"

    conn = None
    try:
        conn = _get_connection()
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(sql)
            rows = [dict(row) for row in cur.fetchall()]
        return rows, None

    except psycopg2.Error as db_err:
        return [], f"Database error: {db_err}"
    except ValueError as val_err:
        return [], f"Configuration error: {val_err}"
    except Exception as err:
        return [], f"Unexpected error: {err}"
    finally:
        if conn:
            conn.close()

#Using the supabase rpc function, return a random movie's entire row
def fetch_random_movie(supabase_client):
    try:
        response = supabase_client.rpc('random_movie').execute()
        
        if response.data:
            return response.data[0]
        return None
        
    except Exception as e:
        print(f"Error fetching random movie: {e}")
        return None
