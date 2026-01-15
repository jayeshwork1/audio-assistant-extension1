// Mock chrome API storage with proper Promise support
const createStorageMock = () => {
  let storageData = {};
  
  return {
    get: jest.fn((keys, callback) => {
      // Handle both promise and callback styles
      // keys can be a string, array of strings, or null
      let result = {};
      
      if (keys === null) {
        // Return all data when keys is null
        result = storageData;
      } else if (typeof keys === 'string') {
        // Single key as string
        result = { [keys]: storageData[keys] };
      } else if (Array.isArray(keys)) {
        // Array of keys
        keys.forEach(key => {
          if (storageData.hasOwnProperty(key)) {
            result[key] = storageData[key];
          }
        });
      }
      
      if (callback) {
        callback(result);
        return;
      }
      
      // Return a promise that resolves with the result
      return Promise.resolve(result);
    }),
    set: jest.fn((items, callback) => {
      // Store the data
      Object.assign(storageData, items);
      
      if (callback) {
        callback();
        return;
      }
      
      return Promise.resolve();
    }),
    remove: jest.fn((keys, callback) => {
      if (Array.isArray(keys)) {
        keys.forEach(key => delete storageData[key]);
      } else if (typeof keys === 'string') {
        delete storageData[keys];
      }
      
      if (callback) {
        callback();
        return;
      }
      
      return Promise.resolve();
    }),
    // Helper to reset storage for tests
    __reset__: () => { storageData = {}; },
    __setData__: (data) => { storageData = data; },
    __getData__: () => storageData
  };
};

global.chrome = {
  storage: {
    session: createStorageMock(),
    local: createStorageMock(),
  },
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn(),
    },
  },
};

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(),
  },
});

// Mock uuid module
let uuidCounter = 0;
jest.mock('uuid', () => ({
  v4: jest.fn(() => `mock-uuid-${Date.now()}-${uuidCounter++}`),
}));

// Mock crypto.randomUUID for Node.js environment
let cryptoCounter = 0;
if (typeof global.crypto === 'undefined') {
  global.crypto = {
    randomUUID: jest.fn(() => `mock-uuid-${Date.now()}-${cryptoCounter++}`),
  };
} else if (!global.crypto.randomUUID) {
  global.crypto.randomUUID = jest.fn(() => `mock-uuid-${Date.now()}-${cryptoCounter++}`);
}
