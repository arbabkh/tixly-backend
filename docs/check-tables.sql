-- Check if tables exist in database
SELECT 
    table_name,
    table_type
FROM information_schema.tables
WHERE table_schema = 'public'
    AND table_name IN ('GiftCard', 'ClaimedPackage', 'RedeemedGiftCard')
ORDER BY table_name;
