# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Speed Test Configuration

The speed test service uses configurable upload endpoints for accurate upload speed measurements. By default, it uses public demo APIs, but for production deployments, you should configure your own upload servers to ensure privacy and reliability.

### Configuring Upload Servers

To set custom upload servers, use the `setUploadServers` function:

```typescript
import { speedTestService } from './services/SpeedTestService';

// Set your own upload servers
speedTestService.setUploadServers([
  'https://your-upload-server.com/upload',
  'https://backup-upload-server.com/upload',
]);
```

### Upload Server Requirements

Your upload servers should:

- Accept POST requests with binary data
- Return a successful HTTP response (200-299) on upload completion
- Handle concurrent uploads (the service uses parallel connections)
- Be reliable and have good bandwidth
- Respect user privacy (do not log or store uploaded data)

### Health Checking

The service automatically performs health checks on upload servers before use. Unhealthy servers are skipped, and the service falls back to default servers if no custom servers are available.

### Privacy Considerations

- Avoid using public APIs that may log user traffic
- Use HTTPS for all upload endpoints
- Consider implementing rate limiting on your servers
- Do not store or analyze uploaded test data

### Example Server Implementation

A simple Node.js/Express upload endpoint:

```javascript
app.post('/upload', (req, res) => {
  // Consume the stream but don't store data
  req.on('data', () => {});
  req.on('end', () => {
    res.status(200).send('OK');
  });
});
```

## Google Play Publishing Requirements

### QUERY_ALL_PACKAGES Permission Declaration

This app requests the `android.permission.QUERY_ALL_PACKAGES` permission, which is restricted by Google Play. Before publishing to the Play Store, you must:

1. **Submit a Permission Declaration** in the Google Play Console:
   - Go to Play Console > App Content > Sensitive app permissions
   - Select "QUERY_ALL_PACKAGES" and provide justification

2. **Justification Details**:
   - **Core Functionality**: App scanning and security analysis
   - **Why Required**: To detect installed apps for malware scanning on Android 11+ (API 30+)
   - **User Benefit**: Enhanced security through comprehensive threat detection
   - **Data Handling**: No app data is collected or transmitted; only package names are analyzed locally

3. **Declaration Timeline**: Submit at least 1-2 weeks before release to allow Google review

**Important**: Do not publish builds with this permission without the approved declaration, as it will be rejected by Google Play.

### Alternative: Targeted Package Visibility

If you prefer not to use QUERY_ALL_PACKAGES, you can implement targeted visibility using `<queries>` in AndroidManifest.xml:

```xml
<queries>
  <intent>
    <action android:name="android.intent.action.MAIN" />
    <category android:name="android.intent.category.LAUNCHER" />
  </intent>
</queries>
```

However, this limits scanning to launchable apps only and may miss system apps or services.
