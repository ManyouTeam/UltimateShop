package cn.superiormc.ultimateshop.managers;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.SchedulerUtil;
import cn.superiormc.ultimateshop.utils.TextUtil;

import java.io.Closeable;
import java.io.IOException;
import java.net.URL;
import java.net.URLClassLoader;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.function.Consumer;

public class RedisSyncManager extends AbstractManager {

    private static final String MAVEN_CENTRAL = "https://repo1.maven.org/maven2/";

    public static volatile RedisSyncManager redisSyncManager;

    private final BlockingQueue<String> outgoing = new ArrayBlockingQueue<>(4096);

    private volatile boolean connected;

    private volatile boolean stopped;

    private URLClassLoader clientClassLoader;

    private Closeable client;

    public RedisSyncManager() {
        if (!enableThis()) {
            return;
        }
        String path = "bungeecord-sync.redis.";
        Properties settings = new Properties();
        for (String key : List.of("uri", "host", "username", "password", "channel")) {
            settings.setProperty(key, ConfigManager.configManager.getString(path + key, ""));
        }
        int port = ConfigManager.configManager.getInt(path + "port", 6379);
        int timeout = ConfigManager.configManager.getInt(path + "timeout-ms", 3000);
        int database = ConfigManager.configManager.getInt(path + "database", 0);
        if (timeout < 1 || settings.getProperty("channel").isBlank() || settings.getProperty("uri").isBlank()
                && (port < 1 || port > 65535 || database < 0 || settings.getProperty("host").isBlank())) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Invalid bungeecord-sync.redis host, port, database, "
                    + "channel or timeout-ms. Using BungeeCord notifications.");
            return;
        }
        settings.setProperty("port", String.valueOf(port));
        settings.setProperty("database", String.valueOf(database));
        settings.setProperty("timeout-ms", String.valueOf(timeout));
        settings.setProperty("ssl", String.valueOf(ConfigManager.configManager.getBoolean(path + "ssl")));
        boolean autoDownload = ConfigManager.configManager.config.getBoolean(path + "auto-download", true);
        redisSyncManager = this;
        SchedulerUtil.runTaskAsynchronously(() -> init(settings, autoDownload));
    }

    public static boolean enableThis() {
        return BungeeCordManager.enableThis() && ConfigManager.configManager.getBoolean("bungeecord-sync.redis.enabled");
    }

    private void init(Properties settings, boolean autoDownload) {
        try {
            URL[] urls = resolveClientJars(autoDownload);
            synchronized (this) {
                if (stopped) {
                    return;
                }
                // The client and Jedis must resolve in the same loader. Only JDK types cross this boundary.
                clientClassLoader = new URLClassLoader(urls, ClassLoader.getPlatformClassLoader());
                Class<? extends Closeable> clientType = clientClassLoader
                        .loadClass("cn.superiormc.ultimateshop.managers.RedisSyncClient").asSubclass(Closeable.class);
                Consumer<String> receiver = this::receive;
                Consumer<Boolean> connection = this::connectionChanged;
                Consumer<String> errors = this::reportError;
                client = clientType.getConstructor(Properties.class, BlockingQueue.class, Consumer.class,
                                Consumer.class, Consumer.class)
                        .newInstance(settings, outgoing, receiver, connection, errors);
            }
        } catch (ReflectiveOperationException | LinkageError | IOException | RuntimeException exception) {
            reportError("Cannot load bungeecord-sync.redis: " + exception.getMessage() + ". Using BungeeCord notifications.");
            disable();
        }
    }

    private URL[] resolveClientJars(boolean autoDownload) throws IOException {
        List<URL> urls = new ArrayList<>();
        urls.add(UltimateShop.class.getProtectionDomain().getCodeSource().getLocation());
        urls.add(CommonUtil.resolveLibrary("jedis-5.0.2.jar",
                MAVEN_CENTRAL + "redis/clients/jedis/5.0.2/jedis-5.0.2.jar", autoDownload));
        urls.add(CommonUtil.resolveLibrary("commons-pool2-2.11.1.jar",
                MAVEN_CENTRAL + "org/apache/commons/commons-pool2/2.11.1/commons-pool2-2.11.1.jar", autoDownload));
        urls.add(CommonUtil.resolveLibrary("json-20231013.jar",
                MAVEN_CENTRAL + "org/json/json/20231013/json-20231013.jar", autoDownload));
        urls.add(CommonUtil.resolveLibrary("gson-2.10.1.jar",
                MAVEN_CENTRAL + "com/google/code/gson/gson/2.10.1/gson-2.10.1.jar", autoDownload));
        urls.add(CommonUtil.resolveLibrary("slf4j-api-1.7.36.jar",
                MAVEN_CENTRAL + "org/slf4j/slf4j-api/1.7.36/slf4j-api-1.7.36.jar", autoDownload));
        return urls.toArray(new URL[0]);
    }

    private void connectionChanged(boolean available) {
        connected = available;
        if (available && !stopped) {
            SchedulerUtil.runSync(() -> {
                if (!stopped && BungeeCordManager.bungeeCordManager != null) {
                    TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fRedis sync connected.");
                    BungeeCordManager.bungeeCordManager.refreshServerTimes(null);
                }
            });
        }
    }

    private void receive(String payload) {
        if (!stopped) {
            SchedulerUtil.runSync(() -> {
                if (!stopped && BungeeCordManager.bungeeCordManager != null) {
                    BungeeCordManager.bungeeCordManager.handleSyncPayload(payload);
                }
            });
        }
    }

    private void reportError(String message) {
        if (!stopped) {
            ErrorManager.errorManager.sendErrorMessage("§cError: " + message);
        }
    }

    public boolean publish(String payload) {
        if (!connected || stopped) {
            return false;
        }
        if (!outgoing.offer(payload)) {
            reportError("Redis sync queue full. Using BungeeCord notifications.");
            return false;
        }
        return true;
    }

    public synchronized void disable() {
        stopped = true;
        connected = false;
        if (redisSyncManager == this) {
            redisSyncManager = null;
        }
        try (URLClassLoader loader = clientClassLoader; Closeable active = client) {
            outgoing.clear();
        } catch (IOException exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Cannot close Redis sync: " + exception.getMessage());
        }
    }
}
