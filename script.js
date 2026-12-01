
// =====================================
// GITHUB EXPLORER
// GitHub API Integration
// =====================================

// HTML Elements
const searchForm = document.getElementById("searchForm");
const usernameInput = document.getElementById("usernameInput");
const searchBtn = document.getElementById("searchBtn");

const message = document.getElementById("message");
const profileContainer = document.getElementById("profileContainer");
const repositoriesContainer = document.getElementById("repositoriesContainer");

// GitHub API Base URL
const API_URL = "https://api.github.com/users/";

// =====================================
// SEARCH FORM EVENT
// =====================================

let allRepositories = [];
let currentPage = 1;
const REPOS_PER_PAGE = 6;

searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const username = usernameInput.value.trim();

    if (username === "") {
        showMessage("Please enter a GitHub username.");
        return;
    }

    searchGitHubUser(username);
});

// =====================================
// FETCH GITHUB USER
// =====================================

async function searchGitHubUser(username) {

    // Reset previous results
    profileContainer.innerHTML = "";
    repositoriesContainer.innerHTML = "";

    message.style.display = "block";
    message.innerHTML = "<h2>Loading...</h2><p>Fetching GitHub profile...</p>";

    searchBtn.disabled = true;
    searchBtn.textContent = "Searching...";

    try {

        const response = await fetch(
            `${API_URL}${encodeURIComponent(username)}`
        );

        if (!response.ok) {

            if (response.status === 404) {
                throw new Error("GitHub user not found. Please check the username.");
            }

            if (response.status === 403 || response.status === 429) {
                throw new Error("GitHub API rate limit reached. Please try again later.");
            }

            throw new Error("Something went wrong. Please try again.");
        }

        const userData = await response.json();

        // Display user profile
        displayUserProfile(userData);

        // Fetch user repositories
        await fetchRepositories(username);

        message.style.display = "none";

    } catch (error) {

        showMessage(error.message);

    } finally {

        searchBtn.disabled = false;
        searchBtn.textContent = "Search";

    }
}

// =====================================
// DISPLAY USER PROFILE
// =====================================

function displayUserProfile(user) {

    profileContainer.innerHTML = `

        <div class="profile-card">

            <img
                src="${escapeHTML(user.avatar_url)}"
                alt="${escapeHTML(user.login)} profile picture"
            >

            <div class="profile-info">

                <h2>${escapeHTML(user.name || user.login)}</h2>

                <p>@${escapeHTML(user.login)}</p>

                <p>
                    ${escapeHTML(user.bio || "No bio available.")}
                </p>

                <div class="profile-stats">

                    <span>👥 ${user.followers} Followers</span>

                    <span>➡️ ${user.following} Following</span>

                    <span>📁 ${user.public_repos} Repositories</span>

                </div>

                <a
                    href="${escapeHTML(user.html_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="profile-link"
                >
                    View GitHub Profile ↗
                </a>

            </div>

        </div>

    `;
}

// =====================================
// FETCH REPOSITORIES
// =====================================

async function fetchRepositories(username) {

    const response = await fetch(
        `${API_URL}${encodeURIComponent(username)}/repos?sort=updated&per_page=100`
    );

    if (!response.ok) {
        throw new Error("Profile found, but repositories could not be loaded.");
    }

    const repositories = await response.json();

    displayRepositories(repositories);
}

// =====================================
// DISPLAY REPOSITORIES
// =====================================



function displayRepositories(repositories) {

    allRepositories = repositories;
    currentPage = 1;

    renderRepositories();
}

function renderRepositories() {

    if (allRepositories.length === 0) {
        repositoriesContainer.innerHTML = `
            <h2 class="repo-heading">Public Repositories (0)</h2>
            <p>No public repositories found.</p>
        `;
        return;
    }

    const searchValue =
        document.getElementById("repoSearch")?.value.toLowerCase() || "";

    const languageValue =
        document.getElementById("languageFilter")?.value || "";

    const sortValue =
        document.getElementById("sortRepos")?.value || "updated";

    // Search and language filter
    let filteredRepos = allRepositories.filter(repo => {

        const matchesSearch =
            repo.name.toLowerCase().includes(searchValue) ||
            (repo.description || "").toLowerCase().includes(searchValue);

        const matchesLanguage =
            !languageValue || repo.language === languageValue;

        return matchesSearch && matchesLanguage;
    });

    // Sorting
    if (sortValue === "stars") {
        filteredRepos.sort(
            (a, b) => b.stargazers_count - a.stargazers_count
        );
    } else if (sortValue === "name") {
        filteredRepos.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    } else {
        filteredRepos.sort(
            (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
        );
    }

    const totalPages = Math.ceil(
        filteredRepos.length / REPOS_PER_PAGE
    );

    if (totalPages > 0 && currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * REPOS_PER_PAGE;

    const visibleRepos = filteredRepos.slice(
        startIndex,
        startIndex + REPOS_PER_PAGE
    );

    const languages = [...new Set(
        allRepositories
            .map(repo => repo.language)
            .filter(Boolean)
    )].sort();

    repositoriesContainer.innerHTML = `

        <h2 class="repo-heading">
            Public Repositories (${filteredRepos.length})
        </h2>

        <div class="repo-toolbar">

            <input
                type="search"
                id="repoSearch"
                placeholder="Search repositories..."
                value="${escapeHTML(searchValue)}"
            >

            <select id="languageFilter">
                <option value="">All Languages</option>

                ${languages.map(language => `
                    <option
                        value="${escapeHTML(language)}"
                        ${language === languageValue ? "selected" : ""}
                    >
                        ${escapeHTML(language)}
                    </option>
                `).join("")}

            </select>

            <select id="sortRepos">
                <option value="updated" ${sortValue === "updated" ? "selected" : ""}>
                    Recently Updated
                </option>

                <option value="stars" ${sortValue === "stars" ? "selected" : ""}>
                    Most Stars
                </option>

                <option value="name" ${sortValue === "name" ? "selected" : ""}>
                    Name A-Z
                </option>
            </select>

        </div>

        ${
            visibleRepos.length > 0
            ? `
                <div class="repo-grid">

                    ${visibleRepos.map(repo => `

                        <div class="repo-card">

                            <h3>
                                <a
                                    href="${escapeHTML(repo.html_url)}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    ${escapeHTML(repo.name)}
                                </a>
                            </h3>

                            <p>
                                ${escapeHTML(
                                    repo.description || "No description available."
                                )}
                            </p>

                            <div class="repo-meta">
                                <span>⭐ ${repo.stargazers_count}</span>
                                <span>🍴 ${repo.forks_count}</span>
                                <span>${escapeHTML(repo.language || "Not specified")}</span>
                            </div>

                        </div>

                    `).join("")}

                </div>
            `
            : `<p class="no-repos">No matching repositories found.</p>`
        }

        ${
            totalPages > 1
            ? `
                <div class="repo-pagination">

                    <button
                        id="prevPage"
                        type="button"
                        ${currentPage === 1 ? "disabled" : ""}
                    >
                        Previous
                    </button>

                    <span>Page ${currentPage} of ${totalPages}</span>

                    <button
                        id="nextPage"
                        type="button"
                        ${currentPage === totalPages ? "disabled" : ""}
                    >
                        Next
                    </button>

                </div>
            `
            : ""
        }

    `;

    // Search event
    document.getElementById("repoSearch").addEventListener("input", () => {
        currentPage = 1;
        renderRepositories();
        document.getElementById("repoSearch").focus();
    });

    // Language filter event
    document.getElementById("languageFilter").addEventListener("change", () => {
        currentPage = 1;
        renderRepositories();
    });

    // Sorting event
    document.getElementById("sortRepos").addEventListener("change", () => {
        currentPage = 1;
        renderRepositories();
    });

    // Previous page
    document.getElementById("prevPage")?.addEventListener("click", () => {
        currentPage--;
        renderRepositories();
    });

    // Next page
    document.getElementById("nextPage")?.addEventListener("click", () => {
        currentPage++;
        renderRepositories();
    });
}


// =====================================
// SHOW MESSAGE
// =====================================

function showMessage(text) {

    message.style.display = "block";

    const heading = document.createElement("h2");
    heading.textContent = "Notice";

    const paragraph = document.createElement("p");
    paragraph.textContent = text;

    message.replaceChildren(heading, paragraph);

}

// =====================================
// BASIC HTML ESCAPING
// =====================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(character) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}
