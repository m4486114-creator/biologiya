import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';

let embeddedServer: MongoMemoryServer | null = null;

function isPortOpen(host: string, port: number, timeoutMs = 800): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

export async function ensureMongoUri(): Promise<string> {
  const configuredUri = process.env.MONGODB_URI;
  if (configuredUri) {
    return configuredUri;
  }

  const defaultPortOpen = await isPortOpen('127.0.0.1', 27017);
  if (defaultPortOpen) {
    return 'mongodb://127.0.0.1:27017/anatomy_lab';
  }

  const blenderCrt = 'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.crt';
  if (fs.existsSync(blenderCrt) && !process.env.PATH?.includes(blenderCrt)) {
    process.env.PATH = `${blenderCrt};${process.env.PATH ?? ''}`;
  }

  const dbPath = path.resolve(process.cwd(), '.mongodb-data');
  fs.mkdirSync(dbPath, { recursive: true });

  embeddedServer = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbName: 'anatomy_lab',
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });

  const uri = embeddedServer.getUri('anatomy_lab');
  console.log(`[MongoDB] Local mongod started at ${uri} (dbPath: ${dbPath})`);
  return uri;
}

export async function stopEmbeddedMongo(): Promise<void> {
  if (embeddedServer) {
    await embeddedServer.stop();
    embeddedServer = null;
  }
}

