// ==========================================
// BullMQ with Redis - Job Queue Example
// ==========================================
// This example demonstrates how to use BullMQ for background job processing
// Prerequisites: Redis server running (use Docker: docker run -d -p 6379:6379 redis)

import express from 'express';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

// ==========================================
// Configuration
// ==========================================
const PORT = process.env.PORT || 3000;
const REDIS_HOST = 'localhost';
const REDIS_PORT = 6379;
const QUEUE_NAME = 'foo';

// ==========================================
// Redis Connection Setup
// ==========================================
// IORedis connection with maxRetriesPerRequest: null required for BullMQ
const connection = new IORedis({
    host: REDIS_HOST,
    port: REDIS_PORT,
    maxRetriesPerRequest: null
});

// ==========================================
// BullMQ Queue Setup
// ==========================================
// Queue is used to add jobs
const myQueue = new Queue(QUEUE_NAME,
    {
        connection,
        defaultJobOptions: {            // Default options for all jobs, Setting on global level. we can also set on per job basis while adding job.
            attempts: 3,               // Retry a failed job 3 times
            // backoff: { type: 'exponential', delay: 5000 }, // Exponential backoff starting at 5 seconds
            removeOnComplete: true,
            removeOnFail: true
        }
    }
);

// ==========================================
// Helper Functions
// ==========================================

/**
 * Simulates async work with a delay
 * @param {number} ms - Milliseconds to delay
 * @returns {Promise} - Resolves after delay
 */
function delay(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}

/**
 * Adds a job to the queue
 * @param {Object} data - Job data to process
 */
async function addJobs(data) {
    const job = await myQueue.add('myJobName', data, {

        // THESE CONFIG OVERRIDE THE GLOBAL DEFAULTS SET IN THE QUEUE
        attempts: 2, // Override default attempts for this job
        backoff: { type: 'fixed', delay: 3000 }, // Fixed backoff of 3 seconds. Once a job fails, it will wait for 3 seconds before retrying.
        removeOnFail: {
            age: 3600 // 1 hour me failed jobs bhi clear
        }
    });
    console.log('✅ Job added to the queue');
    return job;
}

// ==========================================
// Worker Setup (Job Processor)
// ==========================================
// Worker watches the queue and processes jobs as they arrive
// Each job will be processed with a 5-second delay
const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
        console.log(`🔄 Processing job ${job.id} with data:`, job.data);

        // Simulate async work - IMPORTANT: Create new promise for each job
        await delay(5000); // 5 second delay

        console.log(`✅ Job ${job.id} completed`);
    },
    {
        connection,
        concurrency: 5 // Process up to 5 jobs concurrently. 5 worker will run parellel jobs.
    }
);

// Worker event listeners for monitoring
worker.on('completed', (job) => {
    console.log(`===================Job ${job.id} has been completed===================`);
});

worker.on('failed', (job, err) => {
    console.error(`❌ Job ${job.id} has failed with error:`, err.message);
});

// ==========================================
// Express Server Setup
// ==========================================
const app = express();

// Route: Home
app.get('/', (req, res) => {
    res.send('BullMQ Job Queue Server - Use /add-job to add a job');
});

// Route: Add job to the queue
app.get('/add-job', async (req, res) => {
    try {
        const data = { timestamp: Date.now(), message: 'Hello from job!' };
        const jobResponse = await addJobs(data);
        res.json({
            success: true,
            message: 'Job added to queue successfully!',
            data,
            jobResponse
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log(`📝 Visit http://localhost:${PORT}/add-job to add a job`);
    console.log(`⚙️  Worker is watching queue: ${QUEUE_NAME}`);
});