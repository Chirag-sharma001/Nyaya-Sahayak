/**
 * Mock AWS Service for testing and local development
 * DO NOT connect to real AWS in this file.
 */

export const uploadToS3 = async (fileBuffer: Buffer, fileName: string): Promise<string> => {
    console.log(`[Mock AWS] Uploading ${fileName} to S3...`);
    return Promise.resolve(`https://mock-s3-bucket.s3.amazonaws.com/${fileName}`);
};

export const saveToDynamo = async (tableName: string, data: any): Promise<boolean> => {
    console.log(`[Mock AWS] Saving data to DynamoDB table: ${tableName}...`);
    return Promise.resolve(true);
};

export const generateEmbedding = async (text: string): Promise<number[]> => {
    console.log(`[Mock AWS] Generating embedding for text logic...`);
    // Return a mock 1536-dimensional vector (or whatever dimension required)
    return Promise.resolve(Array(1536).fill(0.1));
};

export const callBedrockModel = async (prompt: string): Promise<string> => {
    console.log(`[Mock AWS] Calling Bedrock model with prompt...`);
    return Promise.resolve(`Mock Bedrock response for prompt: "${prompt.substring(0, 50)}..."`);
};
