const CALIBRATE = true;
const CAMPUS_CENTER = {lat: 34.2400, lng: -118.5290};
const MAP_ZOOM = 17;

// The five quiz locations. Four are your choice, one is the professor's.
// TODO: replace every bounds value with real coordinates from calibration mode.
// north/south = latitude of the top/bottom edge, east/west = longitude of the right/left edge.
const locations = [
    {name: "University Library",        bounds: {north: 34.2405, south: 34.2398, east: -118.5285, west: -118.5295}},
    {name: "University Student Union",  bounds: {north: 34.2410, south: 34.2405, east: -118.5275, west: -118.5285}},
    {name: "SRC",                       bounds: {north: 34.2395, south: 34.2390, east: -118.5295, west: -118.5305}},
    {name: "Jacaranda Hall",            bounds: {north: 34.2392, south: 34.2387, east: -118.5280, west: -118.5290}},
    {name: "Professor's location",      bounds: {north: 34.2408, south: 34.2403, east: -118.5300, west: -118.5310}}
];

let map;
let currentIndex = 0;
let correctCount = 0;

const logElement = document.getElementById("log");
const resultElement = document.getElementById("result");

// Map setup (called by the Google Maps script)

function initMap() {
    map = new google.maps.Map(document.getElementById("map"), {
        center: CAMPUS_CENTER,
        zoom: MAP_ZOOM,
        // Panning and zooming stay turned off:
        gestureHandling: "none",       // no drag, pinch, or scroll-wheel zoom
        zoomControl: false,
        disableDoubleClickZoom: true,  // double click must NOT zoom, we use it to answer
        keyboardShortcuts: false,      // no arrow-key panning or +/- zoom
        // Hide place labels so the map does not give away the answers
        styles: [{featureType: "poi", elementType: "labels", stylers: [{visibility: "off"}]}]
    });

    map.addListener("dblclick", handleDoubleClick);
    askQuestion();
}

// Quiz logic
// Show the next "Where is ..." prompt
function askQuestion() {
    const prompt = document.createElement("div");
    prompt.className = "question";
    prompt.textContent = "Where is " + locations[currentIndex].name + "?";
    logElement.appendChild(prompt);
}

// Runs when the user double clicks the map
function handleDoubleClick(event) {
    if (CALIBRATE) {
        console.log("lat: " + event.latLng.lat().toFixed(5) + ", lng: " + event.latLng.lng().toFixed(5));
    }

    if (quizOver) {
        return;
    }

    // Start the timer on the first answer
    if (timerId === null) {
        startTimer();
    }

    const target = locations[currentIndex];
    const targetBounds = new google.maps.LatLngBounds(
        {lat: target.bounds.south, lng: target.bounds.west},   // south-west corner
        {lat: target.bounds.north, lng: target.bounds.east}    // north-east corner
    );

    // contains() is true when the clicked point is inside the rectangle
    const isCorrect = targetBounds.contains(event.latLng);

    if (isCorrect) {
        correctCount++;
    }

    showFeedback(isCorrect);
    drawRectangle(targetBounds, isCorrect);

    currentIndex++;
    if (currentIndex < locations.length) {
        askQuestion();
    } else {
        finishQuiz();
    }
}

// Add the correct/wrong message under the question
function handleDoubleClick(event) {
    if (currentIndex >= locations.length) {
        return;   // quiz is finished
    }

    const b = locations[currentIndex].bounds;
    const bounds = new google.maps.LatLngBounds(
        {lat: b.south, lng: b.west},
        {lat: b.north, lng: b.east}
    );
    const isCorrect = bounds.contains(event.latLng);

    if (isCorrect) {
        correctCount++;
    }

    // Feedback message
    const message = document.createElement("div");
    message.className = isCorrect ? "correct" : "wrong";
    message.textContent = isCorrect ? "Your answer is correct!!" : "Sorry wrong location.";
    logElement.appendChild(message);

    // Green rectangle if correct, red if wrong
    const color = isCorrect ? "#2e8b2e" : "#ff0000";
    new google.maps.Rectangle({
        map: map,
        bounds: bounds,
        strokeColor: color,
        fillColor: color,
        fillOpacity: 0.35,
        clickable: false   // lets double clicks pass through the rectangle
    });

    currentIndex++;
    if (currentIndex < locations.length) {
        askQuestion();
    } else {
        resultElement.textContent = correctCount + " Correct, " + (locations.length - correctCount) + " Incorrect";
    }
}