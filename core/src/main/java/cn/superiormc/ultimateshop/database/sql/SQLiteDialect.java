package cn.superiormc.ultimateshop.database.sql;

public class SQLiteDialect extends DatabaseDialect {

    @Override
    public boolean matches(String jdbcUrl) {
        return jdbcUrl.startsWith("jdbc:sqlite:");
    }

    @Override
    public boolean supportsServerSync(String jdbcUrl) {
        return false;
    }

    @Override
    public String dateTimeType() {
        return "TEXT";
    }

    @Override
    public int maxPoolSize() {
        return 1;
    }

    @Override
    public int minIdle() {
        return 1;
    }

    @Override
    public boolean forceSingleConnection() {
        return true;
    }

    @Override
    public boolean supportBatch() {
        return false;
    }

    @Override
    public String createUseTimesTable() {
        return """
            CREATE TABLE IF NOT EXISTS ultimateshop_useTimes (
                playerUUID TEXT NOT NULL,
                shop TEXT NOT NULL,
                product TEXT NOT NULL,
                buyUseTimes INTEGER DEFAULT 0,
                totalBuyUseTimes INTEGER DEFAULT 0,
                sellUseTimes INTEGER DEFAULT 0,
                totalSellUseTimes INTEGER DEFAULT 0,
                lastBuyTime TEXT,
                lastSellTime TEXT,
                lastResetBuyTime TEXT,
                lastResetSellTime TEXT,
                cooldownBuyTime TEXT,
                cooldownSellTime TEXT,
                PRIMARY KEY (playerUUID, shop, product)
            )
        """;
    }

    @Override
    public String createRandomPlaceholderTable() {
        return """
            CREATE TABLE IF NOT EXISTS ultimateshop_randomPlaceholders (
                playerUUID TEXT NOT NULL,
                placeholderID TEXT NOT NULL,
                nowValue TEXT,
                refreshDoneTime TEXT,
                lastResetTime TEXT,
                PRIMARY KEY (playerUUID, placeholderID)
            )
        """;
    }

    @Override
    public String createCustomPlaceholderTable() {
        return """
            CREATE TABLE IF NOT EXISTS ultimateshop_customPlaceholders (
                playerUUID TEXT NOT NULL,
                placeholderID TEXT NOT NULL,
                nowValue TEXT,
                PRIMARY KEY (playerUUID, placeholderID)
            )
        """;
    }

    @Override
    public String createFavouriteTable() {
        return """
            CREATE TABLE IF NOT EXISTS ultimateshop_favourites (
                playerUUID TEXT NOT NULL,
                menuName TEXT NOT NULL,
                sortOrder INTEGER NOT NULL,
                shop TEXT NOT NULL,
                product TEXT NOT NULL,
                PRIMARY KEY (playerUUID, menuName, sortOrder)
            )
        """;
    }

    @Override
    public String upsertUseTimes() {
        return """
            INSERT INTO ultimateshop_useTimes (
                playerUUID, shop, product,
                buyUseTimes, totalBuyUseTimes,
                sellUseTimes, totalSellUseTimes,
                lastBuyTime, lastSellTime,
                lastResetBuyTime, lastResetSellTime,
                cooldownBuyTime, cooldownSellTime
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(playerUUID, shop, product)
            DO UPDATE SET
                buyUseTimes = excluded.buyUseTimes,
                totalBuyUseTimes = excluded.totalBuyUseTimes,
                sellUseTimes = excluded.sellUseTimes,
                totalSellUseTimes = excluded.totalSellUseTimes,
                lastBuyTime = excluded.lastBuyTime,
                lastSellTime = excluded.lastSellTime,
                lastResetBuyTime = excluded.lastResetBuyTime,
                lastResetSellTime = excluded.lastResetSellTime,
                cooldownBuyTime = excluded.cooldownBuyTime,
                cooldownSellTime = excluded.cooldownSellTime
        """;
    }

    @Override
    public String upsertRandomPlaceholder() {
        return """
            INSERT INTO ultimateshop_randomPlaceholders (
                playerUUID, placeholderID,
                nowValue, refreshDoneTime, lastResetTime
            )
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(playerUUID, placeholderID)
            DO UPDATE SET
                nowValue = excluded.nowValue,
                refreshDoneTime = excluded.refreshDoneTime,
                lastResetTime = excluded.lastResetTime
        """;
    }

    @Override
    public String upsertCustomPlaceholder() {
        return """
            INSERT INTO ultimateshop_customPlaceholders (
                playerUUID, placeholderID, nowValue
            )
            VALUES (?, ?, ?)
            ON CONFLICT(playerUUID, placeholderID)
            DO UPDATE SET
                nowValue = excluded.nowValue
        """;
    }

    @Override
    public String deleteFavourites() {
        return "DELETE FROM ultimateshop_favourites WHERE playerUUID = ?";
    }

    @Override
    public String insertFavourite() {
        return """
            INSERT INTO ultimateshop_favourites (
                playerUUID, menuName, sortOrder, shop, product
            )
            VALUES (?, ?, ?, ?, ?)
        """;
    }

    @Override
    public String createTransactionLogTable() {
        return """
            CREATE TABLE IF NOT EXISTS ultimateshop_transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                player_uuid TEXT NOT NULL,
                player_name TEXT NOT NULL,
                shop_id TEXT NOT NULL,
                shop_name TEXT NOT NULL,
                item_id TEXT NOT NULL,
                item_name TEXT NOT NULL,
                action TEXT NOT NULL,
                amount INTEGER NOT NULL,
                multiplier REAL NOT NULL,
                price_text TEXT
            )
        """;
    }

    @Override
    public String insertTransactionLog() {
        return """
            INSERT INTO ultimateshop_transactions
            (created_at, player_uuid, player_name, shop_id, shop_name, item_id, item_name,
             action, amount, multiplier, price_text)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """;
    }

    @Override
    public void needExtraDownload(String jdbcUrl) {
    }
}
