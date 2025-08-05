// Import AWS SDK v3 modules for DynamoDB operations
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient, // High-level client that handles JSON data automatically
  ScanCommand,            // Command to scan/read all items from a table
  PutCommand,             // Command to create or update an item in the table
  GetCommand,             // Command to retrieve a single item by its primary key
  DeleteCommand,          // Command to delete an item from the table
} from "@aws-sdk/lib-dynamodb";

// Create a DynamoDB client instance
// This will use AWS credentials from the Lambda execution environment
const client = new DynamoDBClient({});

// Create a DynamoDB Document client that simplifies working with JSON data
// It automatically converts between JavaScript objects and DynamoDB attribute values
const dynamo = DynamoDBDocumentClient.from(client);

// The name of our DynamoDB table (must match the table created in template.yaml)
const tableName = "http-crud-tutorial-items";

// Main Lambda function handler - this is the entry point when the function is invoked
// event: Contains information about the HTTP request (path, method, body, etc.)
// context: Contains runtime information about the Lambda function execution
// Main Lambda function handler - this is the entry point when the function is invoked
// event: Contains information about the HTTP request (path, method, body, etc.)
// context: Contains runtime information about the Lambda function execution
export const handler = async (event, context) => {
  // Variable to hold the response body that will be sent back to the client
  let body;
  // HTTP status code for the response (200 = success, 400 = error)
  let statusCode = 200;
  // HTTP headers to include in the response
  const headers = {
    "Content-Type": "application/json", // Tell client we're sending JSON data
  };

  try {
    // Use switch statement to handle different API routes
    // event.routeKey contains the HTTP method and path (e.g., "GET /items")
    switch (event.routeKey) {
      // Handle DELETE requests to remove a specific item by ID
      // Handle DELETE requests to remove a specific item by ID
      case "DELETE /items/{id}":
        // Send a delete command to DynamoDB
        await dynamo.send(
          new DeleteCommand({
            TableName: tableName,        // Which table to delete from
            Key: {
              id: event.pathParameters.id, // The ID from the URL path (e.g., /items/123)
            },
          })
        );
        // Set response message confirming deletion
        body = `Deleted item ${event.pathParameters.id}`;
        break;
      
      // Handle GET requests to retrieve a specific item by ID
      // Handle GET requests to retrieve a specific item by ID
      case "GET /items/{id}":
        // Send a get command to DynamoDB to fetch one item
        body = await dynamo.send(
          new GetCommand({
            TableName: tableName,        // Which table to read from
            Key: {
              id: event.pathParameters.id, // The ID from the URL path
            },
          })
        );
        // Extract just the item data from the DynamoDB response
        // DynamoDB returns { Item: {...} }, we just want the {...} part
        body = body.Item;
        break;
      
      // Handle GET requests to retrieve ALL items from the table
      // Handle GET requests to retrieve ALL items from the table
      case "GET /items":
        // Send a scan command to DynamoDB to get all items in the table
        // Note: Scan reads every item in the table - use carefully with large tables!
        body = await dynamo.send(
          new ScanCommand({ TableName: tableName })
        );
        // Extract just the items array from the DynamoDB response
        // DynamoDB returns { Items: [...] }, we just want the [...] part
        body = body.Items;
        break;
      
      // Handle PUT requests to create or update an item
      // Handle PUT requests to create or update an item
      case "PUT /items":
        // Parse the JSON data from the request body
        // event.body contains the raw JSON string sent by the client
        let requestJSON = JSON.parse(event.body);
        
        // Send a put command to DynamoDB to create or update an item
        await dynamo.send(
          new PutCommand({
            TableName: tableName,
            Item: {
              // Extract the fields from the request JSON
              id: requestJSON.id,       // Primary key - required
              price: requestJSON.price, // Item price
              name: requestJSON.name,   // Item name
            },
          })
        );
        // Set response message confirming the operation
        body = `Put item ${requestJSON.id}`;
        break;
      
      // Handle any routes that aren't defined above
      default:
        throw new Error(`Unsupported route: "${event.routeKey}"`);
    }
  } catch (err) {
    // If any error occurs during the database operations, catch it here
    statusCode = 400;        // Set HTTP status to 400 (Bad Request)
    body = err.message;      // Return the error message as the response body
  } finally {
    // This block always runs, whether there was an error or not
    // Convert the response body to a JSON string
    // (DynamoDB operations return objects, but HTTP responses need strings)
    body = JSON.stringify(body);
  }

  // Return the HTTP response object that API Gateway expects
  // This object structure is required for Lambda proxy integration
  return {
    statusCode,  // HTTP status code (200 for success, 400 for error)
    body,        // Response body as a JSON string
    headers,     // HTTP headers to include in the response
  };
};