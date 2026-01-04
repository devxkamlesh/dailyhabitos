-- =============================================
-- Admin Helper Functions
-- =============================================

-- Function to get all public tables
CREATE OR REPLACE FUNCTION get_all_tables()
RETURNS TABLE(table_name text) AS $$
BEGIN
  RETURN QUERY
  SELECT t.tablename::text
  FROM pg_tables t
  WHERE t.schemaname = 'public'
  ORDER BY t.tablename;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get table row counts
CREATE OR REPLACE FUNCTION get_table_stats()
RETURNS TABLE(
  table_name text,
  row_count bigint,
  table_size text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.tablename::text,
    (SELECT COUNT(*) FROM pg_class c WHERE c.relname = t.tablename)::bigint,
    pg_size_pretty(pg_total_relation_size(quote_ident(t.tablename)))::text
  FROM pg_tables t
  WHERE t.schemaname = 'public'
  ORDER BY t.tablename;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to authenticated users (admin check happens in API)
GRANT EXECUTE ON FUNCTION get_all_tables() TO authenticated;
GRANT EXECUTE ON FUNCTION get_table_stats() TO authenticated;

COMMENT ON FUNCTION get_all_tables() IS 'Returns all public schema table names for admin dashboard';
COMMENT ON FUNCTION get_table_stats() IS 'Returns table statistics for admin dashboard';
