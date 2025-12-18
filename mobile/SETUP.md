# Legacy iOS App Setup Guide

This guide will help you build and submit the Legacy iOS app to the Apple App Store.

## Prerequisites

1. **Apple Developer Account** ($99/year)
   - Enroll at: https://developer.apple.com/programs/

2. **Expo Account** (free)
   - Sign up at: https://expo.dev

3. **EAS CLI**
   ```bash
   npm install -g eas-cli
   eas login
   ```

## Configuration Steps

### 1. Update app.json

Edit `app.json` and update:
- `expo.ios.bundleIdentifier`: Your unique bundle ID (e.g., `com.yourcompany.legacy`)
- `expo.extra.eas.projectId`: Get from Expo dashboard after linking
- `expo.owner`: Your Expo username

### 2. Update eas.json

Edit `eas.json` and update:
- `submit.production.ios.appleId`: Your Apple ID email
- `submit.production.ios.ascAppId`: App Store Connect App ID
- `submit.production.ios.appleTeamId`: Your Apple Team ID

### 3. Set API Base URL

Edit `src/api/client.ts`:
- Update the production API URL to your deployed backend

## Building for iOS

### Development Build (Simulator)
```bash
cd mobile
npm install
eas build --platform ios --profile development
```

### TestFlight Build
```bash
eas build --platform ios --profile production
```

### Submit to App Store
```bash
eas submit --platform ios --latest
```

## App Store Requirements

### Required Assets
- App Icon: 1024x1024 PNG (no transparency)
- Screenshots: iPhone 6.5" and 5.5" sizes
- App Preview videos (optional)

### Privacy & Permissions

The app uses these permissions (configure in app.json):
- **Microphone**: For recording life stories
- **Camera**: For adding photos to memories (optional)
- **Photo Library**: For uploading existing photos (optional)

### App Store Listing Content

**App Name**: Legacy - Life Story Journal

**Subtitle**: Record Your Family History

**Description**:
Legacy helps you preserve your life story for future generations through guided audio recordings. Our AI-powered interviewer asks thoughtful follow-up questions to help you share deeper memories.

Features:
- 12-week guided journey through your life
- AI transcription of your recordings
- Personalized follow-up questions based on your family context
- Share your legacy with family members
- Beautiful, timeless design

**Keywords**: family history, memoir, biography, life story, audio journal, grandparents, legacy, memories, transcription

**Category**: Lifestyle

**Privacy Policy URL**: [Your privacy policy URL]

### In-App Purchases (if applicable)

If implementing subscriptions:
1. Create products in App Store Connect
2. Configure StoreKit in the app
3. Implement receipt validation on the server

## Troubleshooting

### Build Failures
- Ensure all dependencies are compatible with Expo SDK version
- Check EAS build logs for specific errors

### Submission Rejections
- Common reasons:
  - Missing privacy policy
  - Incorrect permission descriptions
  - Incomplete metadata
  - Crash on launch

## Enterprise Deployment

For enterprise (internal) distribution:
1. Use Apple Business Manager
2. Configure custom B2B app in App Store Connect
3. Distribute via MDM

## Support

For issues with:
- Expo/EAS: https://docs.expo.dev
- App Store Connect: https://developer.apple.com/support
- This app: Contact your development team
