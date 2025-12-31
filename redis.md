# Redis Quick Reference

## What is Redis?
- **In-memory** key-value data store
- Super fast (100,000+ ops/sec)
- Used for caching, sessions, queues, real-time analytics

---

## Data Structures & Operations

### 1. Strings (Basic Key-Value)
```bash
SET name "John"           # Set a key
GET name                  # Get value → "John"
SET counter 10
INCR counter              # Increment → 11
DECR counter              # Decrement → 10
EXPIRE name 60            # Set TTL (60 seconds)
TTL name                  # Check remaining time
DEL name                  # Delete key
```

### 2. Lists (Ordered, Duplicates Allowed)
```bash
LPUSH tasks "task1"       # Push to left (head)
RPUSH tasks "task2"       # Push to right (tail)
LPOP tasks                # Pop from left
RPOP tasks                # Pop from right
LRANGE tasks 0 -1         # Get all items
LLEN tasks                # Get length
```

### 3. Sets (Unique, Unordered)
```bash
SADD tags "nodejs"        # Add member
SADD tags "redis"
SMEMBERS tags             # Get all members
SISMEMBER tags "nodejs"   # Check if exists → 1 (true)
SREM tags "nodejs"        # Remove member
SCARD tags                # Count members
```

### 4. Hashes (Object-like, Field-Value Pairs)
```bash
HSET user:1 name "John"   # Set field
HSET user:1 age 25
HGET user:1 name          # Get field → "John"
HGETALL user:1            # Get all fields
HMSET user:2 name "Jane" age 30  # Set multiple
HDEL user:1 age           # Delete field
```

### 5. Sorted Sets (Unique, Ordered by Score)
```bash
ZADD leaderboard 100 "player1"   # Add with score
ZADD leaderboard 200 "player2"
ZRANGE leaderboard 0 -1          # Get by rank (low to high)
ZREVRANGE leaderboard 0 -1       # Get by rank (high to low)
ZSCORE leaderboard "player1"     # Get score → 100
ZRANK leaderboard "player1"      # Get rank → 0
```

---

## Common Commands

| Command | Description |
|---------|-------------|
| `KEYS *` | List all keys (avoid in production) |
| `EXISTS key` | Check if key exists |
| `TYPE key` | Get data type of key |
| `EXPIRE key seconds` | Set expiration |
| `PERSIST key` | Remove expiration |
| `FLUSHDB` | Delete all keys in current DB |

---

## Node.js with ioredis

```javascript
const Redis = require('ioredis');
const redis = new Redis(); // localhost:6379

// Basic operations
await redis.set('key', 'value');
const val = await redis.get('key');

// With expiration (EX = seconds)
await redis.set('session', 'data', 'EX', 3600);

// Hash
await redis.hset('user:1', 'name', 'John', 'age', 25);
const user = await redis.hgetall('user:1');

// List
await redis.lpush('queue', 'job1', 'job2');
const job = await redis.rpop('queue');
```

---

## Quick Tips
- Use `:` for key naming: `user:1:profile`, `session:abc123`
- Always set TTL for cache keys
- Use `SCAN` instead of `KEYS` in production
- Redis is single-threaded (one command at a time)
