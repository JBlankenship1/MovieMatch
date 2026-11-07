/*
Stage 3 Guided Drills

Compile:
    tsc --project 03_GUIDED_DRILLS_tsconfig.json

Then open 03_GUIDED_DRILLS.html in your browser.
Use the browser console when instructed.
*/

// DRILL 1
// Find #hello-button and store it in a variable named helloButton.
// Use getElementById.
const helloButton = document.getElementById("hello-button");

// DRILL 2
// If helloButton exists, attach a click listener.
// When clicked:
//   1. print "hello clicked" to the console
//   2. find #hello-output
//   3. change its textContent to "The button works!"
if(helloButton){
    helloButton.addEventListener("click", ()=> {
        console.log("hello clicked");
        const output = document.getElementById("hello-output");
        if(output){
            output.textContent = "The button Works!";
        }
    });
}


// DRILL 3
// Find ALL elements with class .movie-button.
// Tell TypeScript they are HTMLButtonElement objects.
// Store the result in movieButtons.
const movieButtons = document.querySelectorAll<HTMLButtonElement>(
    ".movie-button"
)


// DRILL 4
// Loop through movieButtons with for...of.
// Add a click listener to each button.
// Inside the listener:
//   1. read button.dataset.movieId
//   2. print the movie ID to the console
//   3. add the class "selected" to the clicked button
//   4. find #movie-output
//   5. change its text to: Selected movie ID: <ID>
for(const moviebutton of movieButtons){
    moviebutton.addEventListener("click", () =>{
        const movieID = moviebutton.dataset.movieId;
    
        if(movieID){
            console.log(`${movieID}`);
            
            moviebutton.classList.add("selected");
            
            const movieoutput = document.getElementById("movie-output");
            
            if(movieoutput){
                movieoutput.textContent = `Selected movie id: ${movieID}`;
            }
        }
    });
    
}

