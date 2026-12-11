# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## ABK Ride backend

The app talks to the FastAPI server in `../abk-ride-backend` (see its README to run it).
Copy `.env.example` to `.env`:

- `EXPO_PUBLIC_USE_MOCK_API=false` with `EXPO_PUBLIC_API_URL` pointing at the server uses
  the real API.
- `EXPO_PUBLIC_USE_MOCK_API=true` runs entirely on the built-in mock API.

Local test accounts are listed in the backend README.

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

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.


so now i want the app to flow properly from begining to end

first off, give me a list of all the endpoints an app like this needs to flow properly from the rider to the customer and vice versa. for multiple order tracking, multiple requests and features an app like this should contain

then also make sure the flow is completed. 
So when i select my pick up and drop off, i should get the avg price for each type of ride (car, luxury, keke-maruwa or bike) for that distance and also the distrance measured in km

for a rider, i do not need to fill in any contact details but for a courier i need to fill in the receiver's details

After which i select which i want and then i get to choose my payment method (cash or in app payment) and then the search begins, so it searches for riders with my prefered vehicle type and then suggests them as they bid for my order, so i can view multiple bids at once and then select my preferred bid which then creates an order and then i get to see the rider's location and also i stop receiving bids for that request

Now i should see the selected rider on the map and his proxomity to my location too. For a ride, at pickup the rider confirms i have been picked up and starts the trip. 
After pickup I should see time and distance estimates to my drop off while still having a mapview to track the trip and then on arrival a rider also ends the trip and i get to rate or give a feedback if i want to

- For the courier services, it should be straight forward, riders can aceept multiple courier orders at the same time, this is a move to save them fuel and also increase their income while prioritizing efficiency

So the rider bids for an order, gets it and goes to the pickup, at pickup he confirms the pickup code from the user and then starts his journey to the destination, on arrival he also confirms the drop off code which would have been sent to the receiver and that's how a trip is ended

A user can track the delivery / rider throughout the journey and also make calls and chat them up too

So basically i want a full functioning application
