package cn.superiormc.ultimateshop.managers;

import redis.clients.jedis.DefaultJedisClientConfig;
import redis.clients.jedis.HostAndPort;
import redis.clients.jedis.Jedis;
import redis.clients.jedis.JedisPubSub;
import redis.clients.jedis.exceptions.JedisException;

import java.io.Closeable;
import java.net.URI;
import java.util.Properties;
import java.util.concurrent.BlockingQueue;
import java.util.function.Consumer;
import java.util.function.Supplier;

public class RedisSyncClient extends JedisPubSub implements Closeable {

    private final String channel;

    private final Supplier<Jedis> connect;

    private final BlockingQueue<String> outgoing;

    private final Consumer<String> receiver;

    private final Consumer<Boolean> connection;

    private final Consumer<String> errors;

    private final Thread subscriber;

    private final Thread publisher;

    private volatile Jedis subscription;

    private volatile boolean closed;

    public RedisSyncClient(Properties settings, BlockingQueue<String> outgoing, Consumer<String> receiver,
                           Consumer<Boolean> connection, Consumer<String> errors) {
        this.channel = settings.getProperty("channel");
        this.outgoing = outgoing;
        this.receiver = receiver;
        this.connection = connection;
        this.errors = errors;
        int timeout = Integer.parseInt(settings.getProperty("timeout-ms"));
        String uri = settings.getProperty("uri").trim();
        if (uri.isEmpty()) {
            HostAndPort address = new HostAndPort(settings.getProperty("host"),
                    Integer.parseInt(settings.getProperty("port")));
            DefaultJedisClientConfig.Builder builder = DefaultJedisClientConfig.builder()
                    .timeoutMillis(timeout)
                    .database(Integer.parseInt(settings.getProperty("database")))
                    .ssl(Boolean.parseBoolean(settings.getProperty("ssl")));
            if (!settings.getProperty("username").isEmpty()) {
                builder.user(settings.getProperty("username"));
            }
            if (!settings.getProperty("password").isEmpty()) {
                builder.password(settings.getProperty("password"));
            }
            DefaultJedisClientConfig config = builder.build();
            connect = () -> new Jedis(address, config);
        } else {
            URI address = URI.create(uri);
            connect = () -> new Jedis(address, timeout);
        }
        subscriber = new Thread(this::subscribeLoop, "UltimateShop-Redis-Sub");
        publisher = new Thread(this::publishLoop, "UltimateShop-Redis-Pub");
        subscriber.setDaemon(true);
        publisher.setDaemon(true);
        subscriber.start();
        publisher.start();
    }

    @Override
    public void onSubscribe(String name, int count) {
        if (!closed && channel.equals(name)) {
            connection.accept(true);
        }
    }

    @Override
    public void onMessage(String name, String payload) {
        if (!closed && channel.equals(name)) {
            receiver.accept(payload);
        }
    }

    private void subscribeLoop() {
        while (!closed) {
            try (Jedis jedis = connect.get()) {
                subscription = jedis;
                if (!closed) {
                    jedis.subscribe(this, channel);
                }
            } catch (RuntimeException exception) {
                if (!closed) {
                    errors.accept("Redis subscription failed (" + exception.getClass().getSimpleName()
                            + "). Using BungeeCord notifications and reconnecting in 3s.");
                }
            } finally {
                subscription = null;
                connection.accept(false);
            }
            try {
                Thread.sleep(3000L);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                return;
            }
        }
    }

    private void publishLoop() {
        while (!closed) {
            try {
                String payload = outgoing.take();
                try (Jedis jedis = connect.get()) {
                    while (!closed) {
                        jedis.publish(channel, payload);
                        payload = outgoing.take();
                    }
                }
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                return;
            } catch (JedisException exception) {
                errors.accept("Redis publish failed. Global counts will be refreshed from SQL.");
            }
        }
    }

    @Override
    public void close() {
        closed = true;
        subscriber.interrupt();
        publisher.interrupt();
        Jedis jedis = subscription;
        if (jedis != null) {
            try {
                jedis.disconnect();
            } catch (JedisException exception) {
                errors.accept("Redis subscriber disconnect failed: " + exception.getClass().getSimpleName());
            }
        }
    }
}
