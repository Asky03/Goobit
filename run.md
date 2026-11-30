Starting the proj:
-- npx create-expo-app@latest GoBit --template blank-typescript

-- Set-Location "D:\Project 26X\GoBit"
-- npm install 



Set-Location

installing:
npm install --save-dev @expo/ngrok@^4.1.0

npx expo start 

verify:
npm list @expo/ngrok

run:
npx expo start --tunnel

## Server running
Set-Location "D:\Project 26X\GoBit\server"

npm run dev

## Next terminal 
Set-Location "D:\Project 26X\GoBit"

adb devices

adb reverse tcp:5000 tcp:5000

adb reverse tcp:8082 tcp:8082

adb reverse --list
npx expo start --localhost --port 8082 --clear




## Terminal configuration

## Terminal 1 — Express

Set-Location "D:\Project 26X\GoBit\server"
npm run dev


## Terminal 2 — Expo and ADB

Set-Location "D:\Project 26X\GoBit"

adb devices
adb reverse tcp:5000 tcp:5000
adb reverse tcp:8082 tcp:8082
adb reverse --list

npx expo start --localhost --port 8082



## Terminal 3 — Testing

Invoke-RestMethod http://localhost:5000/health

Invoke-RestMethod http://localhost:5000/health/db

$result = Invoke-RestMethod http://localhost:5000/api/activities

$result.success
$result.data | Format-Table



If the backend and Metro are already running, do not start duplicate instances.