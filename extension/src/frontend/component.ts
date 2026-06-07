import { Resource } from "@backend/types";
import { Logos } from "./logos";

export function header(): string {
    return (
`<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">
<script>
const vscode = acquireVsCodeApi();

window.addEventListener('message', (event) => {
    const elem = document.getElementById("summary" + event.data.id);
    elem.innerHTML = event.data.summary;
});

function toggleSummary(id, url) {
    const elem = document.getElementById("summary" + id);
    const button = document.getElementById(id + "Button");
    if (button.innerHTML=="Show summary") {
        button.innerHTML = "Close summary";
    } else {
        button.innerHTML = "Show summary";
    }
    if (elem.style.display === "none") {
        elem.style.display = "initial";
        if (elem.innerHTML === "") {
            elem.innerHTML = "Loading Summary...";
            vscode.postMessage({
                command: "summary",
                url,
                id
            });
        }
    } else {
        elem.style.display = "none";
    }
}

function trackClickThumbButton(feedbackType) {
    vscode.postMessage({
        command: "feedback",
        text: feedbackType
    });
}

function trackClickThumbUp(id) {
    const elem = document.getElementById(id + "up");
    if (elem.style.backgroundColor === "grey") {
        elem.style.backgroundColor = "white";
    } else {
        elem.style.backgroundColor = "grey";
        trackClickThumbButton("like");
        document.getElementById(id + "down").style.backgroundColor = "white";
        setTimeout(() => {
            document.getElementById(id+"feedbackButtons").style.display = "none";
        }, 500);
    }
}

function trackClickThumbDown(id) {
    const elem = document.getElementById(id + "down");
    if (elem.style.backgroundColor === "grey") {
        elem.style.backgroundColor = "white";
    } else {
        elem.style.backgroundColor = "grey";
        trackClickThumbButton("dislike");
        document.getElementById(id + "up").style.backgroundColor = "white";
        setTimeout(() => {
            document.getElementById(id+"feedbackButtons").style.display = "none";
        }, 500);
    }
}


function trackClick() {
    vscode.postMessage({
        command: "trackClick",
    });
}
</script>
<style>
    .resource {
        font-size: 3vw;
    }
    a:link{
        color: white;
    }
    a:hover {
        color: grey;
    }
    .container {
        font-size: 3vw;
        border-radius: 12px;
        border: 1px solid black;
        padding: 4px;
    }
    .button {
        font-size: 3vw;
        border-radius: 12px;
        border: 1px solid black;
        padding: 8px;
        box-shadow: 5px 5px 5px black;
        box-sizing: border-box;
    }
    button:hover {
        background-color: grey;
    }
    .thumbsbutton {
        font-size: 3vw;
        border-radius: 4px;
        border: 1px solid black;
        padding: 2px;
        box-shadow: 2px 2px 2px black;
        box-sizing: border-box;
    }
    thumbsbutton:hover {
        background-color: grey;
    }

</style>

`
    );
}

export function html(id: number, resource: Resource): string {
    let logo = Logos.internetGlobe;
    if (resource.url.includes("https://stackoverflow.com/")) {
        logo = Logos.stackOverflow;
    }
    return (
        `
        <div class="resource">
            <h4>
                <img src="${logo}" style="float:left; width:24px; height:24px; padding-right:8px;">
                <a href="${resource.url}" onclick="trackClick()">${resource.title} </a>
            </h4>
            <p>${resource.description}</p>
        
            <div>
                <button class="button" onclick="toggleSummary(${id}, '${resource.url}')" id="${id}Button">Show summary</button>
                <p>
                <div id="summary${id}" style="display: none;"></div>
                </p>
            </div>
            <div id="${id}feedbackButtons">
                <i>Was this helpful?</i>
                <button id="${id}up" data-inline="true" class="fa fa-thumbs-up thumbsbutton" onclick="trackClickThumbUp(${id})" ></button>
                <button id="${id}down" data-inline="true" class="fa fa-thumbs-down thumbsbutton" onclick="trackClickThumbDown(${id})"></button>
            </div>
        </div>
        `
    );
}
