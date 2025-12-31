# BullMQ Quick Reference

## What is BullMQ?
- **Job queue** library for Node.js built on Redis
- Handles background jobs, scheduling, retries
- Perfect for: email sending, file processing, API calls, heavy computations

---

## Core Concepts

| Concept | Description |
|---------|-------------|
| **Queue** | Named container for jobs |
| **Job** | Task with data to be processed |
| **Worker** | Processes jobs from queue |
| **Producer** | Adds jobs to queue |

---

## Basic Setup

### 1. Install
```bash
npm install bullmq ioredis
```

### 2. Create a Queue (Producer)
```javascript
const { Queue } = require('bullmq');

const emailQueue = new Queue('emails', {
  connection: {
    host: 'localhost',
    port: 6379
  }
});

// Add a job
await emailQueue.add('send-welcome', {
  to: 'user@example.com',
  subject: 'Welcome!'
});
```

### 3. Create a Worker (Consumer)
```javascript
const { Worker } = require('bullmq');

const worker = new Worker('emails', async (job) => {
  console.log(`Processing job ${job.id}`);
  console.log('Data:', job.data);
  
  // Your job logic here
  await sendEmail(job.data.to, job.data.subject);
  
  return { success: true }; // Return result
}, {
  connection: { host: 'localhost', port: 6379 }
});

// Events
worker.on('completed', (job, result) => {
  console.log(`Job ${job.id} completed!`);
});

worker.on('failed', (job, err) => {
  console.log(`Job ${job.id} failed: ${err.message}`);
});
```

---

## Job Options

```javascript
await queue.add('job-name', { data: 'here' }, {
  delay: 5000,              // Wait 5 seconds before processing
  attempts: 3,              // Retry 3 times on failure
  backoff: {                // Wait between retries
    type: 'exponential',
    delay: 1000
  },
  removeOnComplete: true,   // Auto-delete completed jobs
  removeOnFail: 100,        // Keep last 100 failed jobs
  priority: 1,              // Lower = higher priority
  jobId: 'unique-id'        // Custom job ID (prevents duplicates)
});
```

---

## Scheduled/Repeating Jobs

```javascript
// Repeat every 5 minutes
await queue.add('cleanup', { type: 'cache' }, {
  repeat: {
    every: 5 * 60 * 1000  // milliseconds
  }
});

// Cron pattern (every day at 9am)
await queue.add('daily-report', {}, {
  repeat: {
    pattern: '0 9 * * *'
  }
});
```

---

## Queue Events (QueueEvents)

```javascript
const { QueueEvents } = require('bullmq');

const queueEvents = new QueueEvents('emails', {
  connection: { host: 'localhost', port: 6379 }
});

queueEvents.on('completed', ({ jobId, returnvalue }) => {
  console.log(`Job ${jobId} completed with result:`, returnvalue);
});

queueEvents.on('failed', ({ jobId, failedReason }) => {
  console.log(`Job ${jobId} failed: ${failedReason}`);
});
```

---

## Useful Queue Methods

```javascript
// Get job counts
const counts = await queue.getJobCounts('waiting', 'active', 'completed', 'failed');

// Get specific job
const job = await queue.getJob('job-id');

// Pause/Resume queue
await queue.pause();
await queue.resume();

// Clean old jobs
await queue.clean(60000, 100, 'completed'); // older than 60s, limit 100

// Obliterate (delete queue and all jobs)
await queue.obliterate({ force: true });
```

---

## Job Lifecycle

```
┌─────────┐   ┌─────────┐   ┌─────────┐   ┌───────────┐
│ waiting │ → │  active │ → │completed│   │  failed   │
└─────────┘   └─────────┘   └─────────┘   └───────────┘
                  │                            ↑
                  └──── on error ──────────────┘
```

---

## Quick Tips

- Always handle worker `error` and `failed` events
- Use `removeOnComplete: true` to prevent Redis memory bloat
- One Queue instance per process for producing
- Workers can run in separate processes for scaling
- Use `concurrency` option in Worker for parallel processing:
  ```javascript
  new Worker('queue', processor, { concurrency: 5 })
  ```
- Close connections gracefully:
  ```javascript
  await worker.close();
  await queue.close();
  ```
