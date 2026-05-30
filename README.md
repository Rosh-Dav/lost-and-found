# Lost & Found Web Application

A modern, responsive web application for reporting lost items and finding found items. Built with vanilla HTML, CSS, JavaScript, and powered by Firebase for backend services.

## Features

- **User Authentication**: Secure sign-in and sign-up functionality.
- **Report Lost Items**: Users can post details about items they have lost.
- **Report Found Items**: Users can post details about items they have found.
- **Real-time Database**: Powered by Firebase Firestore for real-time updates and data persistence.
- **Modern UI/UX**: Clean, responsive design with smooth animations and a loading overlay.

## Technologies Used

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6 module syntax)
- **Backend/Database**: Firebase Authentication, Firebase Cloud Firestore
- **Fonts**: Google Fonts (Syne, DM Sans)

## Getting Started

Follow these steps to set up the project locally with your own Firebase database.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/lost-and-found.git
cd lost-and-found
```

### 2. Set Up Firebase

You will need your own Firebase project to run this application.

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **"Add project"** and follow the prompts to create a new project.
3. Once the project is created, click the **Web** icon (</>) to add a web app to your project.
4. Register your app with a nickname (e.g., "LostAndFound").
5. Firebase will provide you with a `firebaseConfig` object. Keep this handy, you will need it in the next step.

### 3. Configure Firebase Services

You need to enable Authentication and Firestore in your Firebase Console.

**Authentication:**
1. In the Firebase Console sidebar, go to **Build** > **Authentication**.
2. Click **Get Started**.
3. Go to the **Sign-in method** tab.
4. Enable **Email/Password** (or any other providers you wish to support).

**Firestore Database:**
1. In the sidebar, go to **Build** > **Firestore Database**.
2. Click **Create database**.
3. Choose **Start in test mode** for local development (make sure to update your security rules before going to production).
4. Choose a location and create the database.

### 4. Connect the App to Your Firebase

1. Open the cloned project in your code editor.
2. Rename the file `firebase-config.example.js` to `firebase-config.js`.
3. Open the newly renamed `firebase-config.js` file.
4. Replace the `firebaseConfig` object with the one you got from your Firebase console in Step 2:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 5. Run the Application

Since this project uses ES modules (`import`/`export`), you cannot simply open `index.html` directly in your browser using the `file://` protocol. You need to serve it over a local web server.

**Option A: Using VS Code Live Server Extension (Recommended)**
1. Install the "Live Server" extension in VS Code.
2. Right-click on `index.html` and select **"Open with Live Server"**.

**Option B: Using Python (if installed)**
1. Open your terminal in the project directory.
2. Run: `python -m http.server 8000` (or `python3 -m http.server 8000`)
3. Open your browser and go to `http://localhost:8000`.

**Option C: Using Node.js `http-server`**
1. Install it globally: `npm install -g http-server`
2. Run it in the project folder: `http-server`
3. Open the provided localhost URL in your browser.

## Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the issues page.

## License

This project is open source and available under the [MIT License](LICENSE).
