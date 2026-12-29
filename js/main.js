/* =========================================================
   SAKWA WANGARA — MAIN JAVASCRIPT
========================================================= */


/* =========================================================
   MOBILE NAVIGATION
========================================================= */

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

function setMenu(open) {
    navLinks.classList.toggle("active", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", function () {
        setMenu(!navLinks.classList.contains("active"));
    });

    navLinks.addEventListener("click", function (event) {
        if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest("#header")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && navLinks.classList.contains("active")) {
            setMenu(false);
            menuToggle.focus();
        }
    });

}


/* =========================================================
   PROGRAMME LINKS
   Choosing a programme selects it in the enquiry form.
========================================================= */

document.querySelectorAll("[data-programme]").forEach(function (link) {
    link.addEventListener("click", function () {
        document.getElementById("trainingProgramme").value = link.dataset.programme;
    });
});


/* =========================================================
   PROGRAMME CARDS
   The arrow buttons move the row by about one screen.
========================================================= */

const programmes = document.getElementById("programmes");
const programmeButtons = document.querySelectorAll("[data-scroll]");

function updateProgrammeButtons() {
    const end = programmes.scrollWidth - programmes.clientWidth;
    programmeButtons[0].disabled = programmes.scrollLeft < 8;
    programmeButtons[1].disabled = programmes.scrollLeft > end - 8;
}

if (programmes) {
    programmeButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            programmes.scrollBy({
                left: Number(button.dataset.scroll) * programmes.clientWidth * 0.8,
                behavior: calm ? "auto" : "smooth"
            });
        });
    });
    programmes.addEventListener("scroll", updateProgrammeButtons, { passive: true });
    window.addEventListener("resize", updateProgrammeButtons);
    updateProgrammeButtons();
}


/* =========================================================
   TRAINING ENQUIRY FORM
========================================================= */

const enquiryForm =
    document.getElementById("trainingEnquiryForm");

const formStatus =
    document.getElementById("formStatus");


/* =========================================================
   CLOUDFLARE WORKER
========================================================= */

const TRAINING_API =
    "https://sakwa-training-enquiries.priorityfixa.workers.dev";


/* =========================================================
   FORM SUBMISSION
========================================================= */

if (enquiryForm) {

    enquiryForm.addEventListener("submit", async function (event) {

        event.preventDefault();


        /* Clear previous status */

        if (formStatus) {

            formStatus.textContent = "";
            formStatus.className = "form-status";

        }


        /* Submit button */

        const submitButton =
            enquiryForm.querySelector(
                'button[type="submit"]'
            );


        const originalButtonText =
            submitButton
                ? submitButton.textContent
                : "Send Enquiry";


        if (submitButton) {

            submitButton.disabled = true;
            submitButton.textContent = "Sending…";
            submitButton.classList.add("is-busy");

        }


        /* Collect form data */

        const formData =
            new FormData(enquiryForm);


        const enquiry = {

            name:
                (formData.get("name") || "").trim(),

            organisation:
                (formData.get("organisation") || "").trim(),

            email:
                (formData.get("email") || "").trim(),

            phone:
                (formData.get("phone") || "").trim(),

            trainingProgramme:
                formData.get("trainingProgramme") || "",

            participants:
                formData.get("participants") || "",

            preferredDate:
                formData.get("preferredDate") || "",

            message:
                (formData.get("message") || "").trim()

        };


        try {

            /* Send enquiry to Cloudflare Worker */

            const response = await fetch(
                TRAINING_API,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(enquiry)
                }
            );


            /* Read Worker response */

            let result = null;

            try {

                result = await response.json();

            } catch (jsonError) {

                result = null;

            }


            /* Successful submission */

            if (
                response.ok &&
                result &&
                result.success === true
            ) {

                if (formStatus) {

                    formStatus.className =
                        "form-status success";

                    formStatus.textContent =
                        "Thank you. Your training enquiry has been submitted successfully. Sakwa will be in touch shortly.";

                }


                /* Only clear after successful submission */

                enquiryForm.reset();

            }


            /* Worker returned an error */

            else {

                let errorMessage =
                    "We could not submit your enquiry. Please try again.";

                if (
                    result &&
                    result.message
                ) {

                    errorMessage =
                        result.message;

                }


                if (formStatus) {

                    formStatus.className =
                        "form-status error";

                    formStatus.textContent =
                        errorMessage;

                }

            }


        }


        /* Connection / network error */

        catch (error) {

            console.error(
                "Training enquiry error:",
                error
            );


            if (formStatus) {

                formStatus.className =
                    "form-status error";

                formStatus.textContent =
                    "Unable to connect to the enquiry service. Your information has NOT been cleared. Please try again, or call or WhatsApp 0738 623 727.";

            }

        }


        /* Restore button */

        if (submitButton) {

            submitButton.disabled = false;
            submitButton.classList.remove("is-busy");

            submitButton.textContent =
                originalButtonText;

        }

    });

}
