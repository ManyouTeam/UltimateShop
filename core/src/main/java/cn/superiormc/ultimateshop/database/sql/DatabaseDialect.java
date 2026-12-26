package cn.superiormc.ultimateshop.database.sql;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.database.DriverShim;
import cn.superiormc.ultimateshop.managers.ErrorManager;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.TextUtil;

import java.net.URL;
import java.net.URLClassLoader;
import java.sql.Driver;
import java.sql.DriverManager;
import java.util.ArrayList;
import java.util.List;

public abstract class DatabaseDialect {

    private final List<Driver> registeredDrivers = new ArrayList<>();

    private final List<URLClassLoader> driverClassLoaders = new ArrayList<>();

    public abstract boolean matches(String jdbcUrl);

    public abstract boolean supportsServerSync(String jdbcUrl);

    public abstract String dateTimeType();

    public abstract int maxPoolSize();

    public abstract int minIdle();

    public abstract String createUseTimesTable();

    public abstract String createRandomPlaceholderTable();

    public String addRandomPlaceholderLastResetTimeColumn() {
        return "ALTER TABLE ultimateshop_randomPlaceholders ADD COLUMN lastResetTime "
                + dateTimeType();
    }

    public abstract String createCustomPlaceholderTable();

    public abstract String createFavouriteTable();

    public abstract String upsertUseTimes();

    public abstract String upsertRandomPlaceholder();

    public abstract String upsertCustomPlaceholder();

    public abstract String deleteFavourites();

    public String deleteUseTimes() {
        return "DELETE FROM ultimateshop_useTimes WHERE playerUUID = ?";
    }

    public String deleteRandomPlaceholders() {
        return "DELETE FROM ultimateshop_randomPlaceholders WHERE playerUUID = ?";
    }

    public String deleteCustomPlaceholders() {
        return "DELETE FROM ultimateshop_customPlaceholders WHERE playerUUID = ?";
    }

    public abstract String insertFavourite();

    public abstract String createTransactionLogTable();

    public abstract String insertTransactionLog();

    public String[] createTransactionLogIndexes() {
        return new String[] {
                "CREATE INDEX IF NOT EXISTS idx_us_transactions_created_at ON ultimateshop_transactions (created_at)",
                "CREATE INDEX IF NOT EXISTS idx_us_transactions_player_uuid ON ultimateshop_transactions (player_uuid)"
        };
    }

    /** 是否支持批量写入 */
    public boolean supportBatch() {
        return true;
    }

    /** 是否强制单连接（SQLite） */
    public boolean forceSingleConnection() {
        return false;
    }

    public abstract void needExtraDownload(String jdbcUrl);

    public void loadDriver(String driverName, String mavenUrl, String driverClassName) {
        try {
            URL jarUrl = CommonUtil.resolveLibrary(driverName + ".jar", mavenUrl, true);
            URLClassLoader loader = new URLClassLoader(new URL[]{jarUrl}, UltimateShop.instance.getClass().getClassLoader());

            // 注册 Driver
            Class<?> driverClass = Class.forName(driverClassName, true, loader);
            Driver driverInstance = (Driver) driverClass.getDeclaredConstructor().newInstance();
            Driver registeredDriver = new DriverShim(driverInstance);
            DriverManager.registerDriver(registeredDriver);
            registeredDrivers.add(registeredDriver);
            driverClassLoaders.add(loader);

            TextUtil.sendMessage(
                    null,
                    TextUtil.pluginPrefix() + " §f" + driverName + " loaded!");
        } catch (Exception | LinkageError exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Failed to load " + driverName + ": " + exception.getMessage());
        }
    }

    public void closeDrivers() {
        for (Driver driver : registeredDrivers) {
            try {
                DriverManager.deregisterDriver(driver);
            } catch (Throwable ignored) {
            }
        }
        registeredDrivers.clear();
        for (URLClassLoader loader : driverClassLoaders) {
            try {
                loader.close();
            } catch (Throwable ignored) {
            }
        }
        driverClassLoaders.clear();
    }
}
