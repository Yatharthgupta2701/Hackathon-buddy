document.addEventListener('DOMContentLoaded', () => {

    // -----------------------------------------
    // ## 1. COMMON SCRIPT: ORBITAL FLUX CURSOR
    // -----------------------------------------
    const PARTICLE_COUNT = 7;
    const particles = [];
    let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
    let prevMouseX = mouseX, prevMouseY = mouseY;
    let mouseSpeed = 0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const isCore = i === 0;
        const pEl = document.createElement('div');
        pEl.className = 'cursor-particle';
        document.body.appendChild(pEl);

        const lEl = isCore ? null : document.createElement('div');
        if (lEl) {
            lEl.className = 'cursor-line';
            document.body.appendChild(lEl);
        }
        particles.push({ el: pEl, lineEl: lEl, isCore: isCore, x: mouseX, y: mouseY, angle: Math.random() * Math.PI * 2, speed: isCore ? 0 : 0.02 + Math.random() * 0.03, distance: 0, targetDistance: isCore ? 0 : 15 });
    }

    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    function animateCursor() {
        const deltaX = mouseX - prevMouseX;
        const deltaY = mouseY - prevMouseY;
        mouseSpeed = Math.sqrt(deltaX*deltaX + deltaY*deltaY);
        prevMouseX = mouseX;
        prevMouseY = mouseY;
        
        particles.forEach(p => {
            if (p.isCore) {
                p.x = mouseX; p.y = mouseY;
                const size = document.body.classList.contains('is-hovering') ? 20 : 12;
                p.el.style.width = `${size}px`; p.el.style.height = `${size}px`;
                p.el.style.background = '#00ffff';
                p.el.style.boxShadow = `0 0 15px #00ffff, 0 0 25px #00ffff`;
            } else {
                p.angle += p.speed;
                const minOrbit = document.body.classList.contains('is-hovering') ? 35 : 15;
                p.targetDistance = minOrbit + mouseSpeed * 1.5;
                p.distance += (p.targetDistance - p.distance) * 0.05;
                p.x = mouseX + Math.cos(p.angle) * p.distance;
                p.y = mouseY + Math.sin(p.angle) * p.distance;
                const size = 6;
                p.el.style.width = `${size}px`; p.el.style.height = `${size}px`;
                p.el.style.background = '#ff6b6b';
                p.el.style.boxShadow = `0 0 8px #ff6b6b`;
                p.lineEl.style.left = `${mouseX}px`;
                p.lineEl.style.top = `${mouseY}px`;
                p.lineEl.style.width = `${p.distance}px`;
                p.lineEl.style.transform = `rotate(${p.angle}rad)`;
            }
            p.el.style.left = `${p.x}px`;
            p.el.style.top = `${p.y}px`;
        });
        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    const setupHoverListeners = () => {
        const hoverQuery = 'a, button, .feature-card, .form-card, .team-size-selector label, input, textarea, .idea-card, .resubmit-btn, .stack-card, .tech-selector, .alternative-card, .current-tech-card';
        document.querySelectorAll(hoverQuery).forEach(el => {
            el.addEventListener('mouseenter', () => document.body.classList.add('is-hovering'));
            el.addEventListener('mouseleave', () => document.body.classList.remove('is-hovering'));
        });
    };
    setupHoverListeners();
    const observer = new MutationObserver(setupHoverListeners);
    observer.observe(document.body, { childList: true, subtree: true });

    // -----------------------------------------
    // ## 2. PAGE-SPECIFIC SCRIPTS
    // -----------------------------------------

    // --- Script for ALL pages (Header Scroll) ---
    if (document.body.id) {
        window.addEventListener('scroll', () => {
            const header = document.getElementById('header');
            if (window.scrollY > 50) { header.classList.add('scrolled'); }
            else { header.classList.remove('scrolled'); }
        });
    }

    // --- Script for form.html (Idea Generation) ---
    if (document.body.id === 'form-page') {
        const hackathonForm = document.getElementById('hackathonForm');
        
        if (hackathonForm) {
            let typingInterval;

            hackathonForm.addEventListener('focusin', (e) => {
                const target = e.target;
                if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                    if (target.value !== '') return;

                    const originalPlaceholder = target.getAttribute('placeholder') || '';
                    if (!target.dataset.originalPlaceholder) {
                        target.dataset.originalPlaceholder = originalPlaceholder;
                    }
                    
                    target.placeholder = '';
                    let i = 0;
                    clearInterval(typingInterval);

                    typingInterval = setInterval(() => {
                        if (i < originalPlaceholder.length) {
                            target.placeholder += originalPlaceholder.charAt(i);
                            i++;
                        } else {
                            clearInterval(typingInterval);
                        }
                    }, 40);
                }
            });

            hackathonForm.addEventListener('focusout', (e) => {
                const target = e.target;
                if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                    clearInterval(typingInterval);
                    if (target.dataset.originalPlaceholder) {
                        target.placeholder = target.dataset.originalPlaceholder;
                    }
                }
            });
        }
        
        if (hackathonForm) {
            hackathonForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('generateBtn');
                btn.innerHTML = 'Generating... 🤖';
                btn.disabled = true;

                const formData = new FormData(hackathonForm);
                const problemStatement = formData.get('problemStatement');
                const solution = formData.get('solution');
                const teamSize = formData.get('teamSize');
                const team = [];
                for (let i = 1; i <= teamSize; i++) {
                    team.push({
                        name: formData.get(`member${i}Name`),
                        skills: formData.get(`member${i}Skills`),
                    });
                }
                
                const apiRequestBody = { problemStatement, solution, team };
                localStorage.setItem('userInput', JSON.stringify(apiRequestBody));

                try {
                    const response = await fetch('/api/agents/idea', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(apiRequestBody),
                    });
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    const result = await response.json();
                    
                    localStorage.setItem('hackathonIdeas', JSON.stringify(result.ideas));
                    btn.innerHTML = 'Ideas Generated! ✨';
                    setTimeout(() => { window.location.href = 'screen2.html'; }, 750);
                } catch (error) {
                    console.error("Error fetching from API:", error);
                    btn.innerHTML = 'Error! Try Again';
                    btn.disabled = false;
                    alert("There was an error connecting to the AI. Please make sure your backend server is running and try again.");
                }
            });
        }

        function generateTeamMembers(count) {
            const container = document.getElementById('teamMembers');
            if(!container) return;
            container.innerHTML = '';
            for (let i = 1; i <= count; i++) {
                const memberCard = document.createElement('div');
                memberCard.className = 'member-card';
                memberCard.style.animation = `slideInRight 0.5s ease-out ${i * 0.1}s forwards`;
                memberCard.style.opacity = '0';
                memberCard.innerHTML = `<div class="member-header">Team Member ${i}</div><div class="member-inputs"><div><label for="member${i}Name">Name</label><input type="text" id="member${i}Name" name="member${i}Name" placeholder="e.g., Alice"/></div><div><label for="member${i}Skills">Primary Skills</label><input type="text" id="member${i}Skills" name="member${i}Skills" placeholder="e.g., React, Figma, Python"/></div></div>`;
                container.appendChild(memberCard);
            }
        }
        const initialTeamSize = document.querySelector('input[name="teamSize"]:checked');
        if(initialTeamSize) { generateTeamMembers(parseInt(initialTeamSize.value)); }
        
        const teamSizeSelector = document.getElementById('teamSizeSelector');
        if(teamSizeSelector) {
            teamSizeSelector.addEventListener('change', (e) => {
                if (e.target.name === 'teamSize') {
                    generateTeamMembers(parseInt(e.target.value));
                }
            });
        }
    }

    // --- Script for screen2.html (Idea Selection) ---
    if (document.body.id === 'screen2-page') {
        const ideasFromStorage = localStorage.getItem('hackathonIdeas');
        const ideas = ideasFromStorage ? JSON.parse(ideasFromStorage) : [];
        const cardContainer = document.getElementById('card-container');
        
        function attachTiltListeners() {
            const cards = document.querySelectorAll('.idea-card');
            cards.forEach(card => {
                card.addEventListener('mousemove', (e) => {
                    const rect = card.getBoundingClientRect();
                    const x = e.clientX - rect.left, y = e.clientY - rect.top;
                    const centerX = card.offsetWidth / 2, centerY = card.offsetHeight / 2;
                    const rotateX = ((y - centerY) / centerY) * -10, rotateY = ((x - centerX) / centerX) * 10;
                    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
                });
                card.addEventListener('mouseleave', () => {
                    card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0)';
                });
            });
        }

        const renderIdeas = (ideasToRender) => {
            if (!cardContainer) return;
            cardContainer.innerHTML = '';
            if (!ideasToRender || ideasToRender.length === 0) {
                cardContainer.innerHTML = `<p class="error-message">Could not load ideas. Please go back and try generating them again.</p>`;
                return;
            }
            ideasToRender.forEach((idea, index) => {
                const functionalityPoints = idea.functionality && Array.isArray(idea.functionality) ? idea.functionality : [];
                const functionalityHtml = functionalityPoints.map(func => `<li>${func}</li>`).join('');
                const title = idea.title || 'Untitled Idea';
                const targetAudience = idea.targetAudience || 'Not specified';
                const difficulty = idea.difficulty || 'Intermediate';
                const cardHtml = `
                    <div class="idea-card" data-idea-index="${index}">
                        <h3>${title}</h3>
                        <ul class="functionality-list">
                            ${functionalityHtml}
                        </ul>
                        <div class="card-info-footer">
                            <div class="target-audience">
                                <h4>Target Audience</h4>
                                <p>${targetAudience}</p>
                            </div>
                            <div class="difficulty-level difficulty-${difficulty.toLowerCase()}">
                                ${difficulty}
                            </div>
                        </div>
                        <div class="card-footer-action">Choose this path ➔</div>
                    </div>`;
                cardContainer.insertAdjacentHTML('beforeend', cardHtml);
            });
            attachTiltListeners();
            setupHoverListeners();
        };

        const handleCardClick = async (event) => {
            const card = event.target.closest('.idea-card');
            if (card) {
                event.preventDefault();
                card.classList.add('is-loading');
                cardContainer.classList.add('selection-made');
                const selectedIndex = parseInt(card.dataset.ideaIndex);
                const selectedIdea = ideas[selectedIndex];
                const userInput = JSON.parse(localStorage.getItem('userInput'));
                if (!selectedIdea || !userInput) {
                    alert("Error: Couldn't find necessary data. Please start over.");
                    card.classList.remove('is-loading');
                    cardContainer.classList.remove('selection-made');
                    return;
                }
                localStorage.setItem('selectedIdea', JSON.stringify(selectedIdea));
                if (!selectedIdea.description) {
                    selectedIdea.description = selectedIdea.functionality ? selectedIdea.functionality.join('. ') : 'A new project idea.';
                }
                try {
                    const response = await fetch('/api/agents/tech', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userInput, selectedIdea }),
                    });
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    const techOptions = await response.json();
                    localStorage.setItem('techOptions', JSON.stringify(techOptions.stacks));
                    window.location.href = 'screen3.html';
                } catch (error) {
                    console.error("Error fetching from Tech Agent API:", error);
                    alert("Could not generate tech stack options. Please try again.");
                    card.classList.remove('is-loading');
                    cardContainer.classList.remove('selection-made');
                }
            }
        };
        if (cardContainer) {
            renderIdeas(ideas);
            cardContainer.addEventListener('click', handleCardClick);
        }
    }

    // --- Script for screen3.html (Stack Selection with Fine-Tuning) ---
    if (document.body.id === 'screen3-page') {
        const techOptions = JSON.parse(localStorage.getItem('techOptions'));
        const container = document.getElementById('stack-options-container');
        const footer = document.getElementById('stack-choice-footer');
        const generateBtn = document.getElementById('generate-roadmap-btn');
        const fineTuningSection = document.getElementById('fine-tuning-section');

        const customToolInput = document.getElementById('custom-tool-input');
        const addToolBtn = document.getElementById('add-tool-btn');
        const addedToolsContainer = document.getElementById('added-tools-container');

        let selectedStack = null;
        let customizations = {};
        let customTools = []; 

        const renderCustomTools = () => {
            addedToolsContainer.innerHTML = '';
            customTools.forEach(tool => {
                const toolTag = document.createElement('div');
                toolTag.className = 'tool-tag';
                toolTag.innerHTML = `
                    <span>${tool}</span>
                    <button class="remove-tool-btn" data-tool="${tool}">×</button>
                `;
                addedToolsContainer.appendChild(toolTag);
            });
        };

        addToolBtn.addEventListener('click', () => {
            const toolName = customToolInput.value.trim();
            if (toolName && customTools.length < 4 && !customTools.includes(toolName)) {
                customTools.push(toolName);
                customToolInput.value = '';
                renderCustomTools();
            }
        });

        addedToolsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-tool-btn')) {
                const toolToRemove = e.target.dataset.tool;
                customTools = customTools.filter(t => t !== toolToRemove);
                renderCustomTools();
            }
        });
        
        const renderStackOptions = (options) => {
            if (!container || !options || options.length === 0) {
                container.innerHTML = `<p class="error-message">Could not load tech stack options. Please go back and try again.</p>`;
                return;
            }
            container.innerHTML = '';
            options.forEach((stack, index) => {
                const recommendedBadge = stack.isRecommended ? '<div class="recommended-badge">Recommended</div>' : '';
                const stackCard = document.createElement('div');
                stackCard.className = 'stack-card';
                if (stack.isRecommended) {
                    stackCard.classList.add('recommended');
                }
                stackCard.dataset.stackIndex = index;
                stackCard.innerHTML = `
                    ${recommendedBadge}
                    <h3>${stack.name}</h3>
                    <div class="stack-details">
                        <p><strong>Frontend:</strong> ${stack.frontend.tech}</p>
                        <p><strong>Backend:</strong> ${stack.backend.tech}</p>
                        <p><strong>Database:</strong> ${stack.database.tech}</p>
                        <p><strong>Deployment:</strong> ${stack.deployment.tech}</p>
                    </div>
                `;
                container.appendChild(stackCard);
            });
            const recommendedCard = container.querySelector('.recommended');
            if (recommendedCard) {
                recommendedCard.classList.add('selected');
                initializeFineTuning(techOptions[parseInt(recommendedCard.dataset.stackIndex)]);
            }
            footer.style.display = 'block';
        };

        const initializeFineTuning = (stack) => {
            selectedStack = stack;
            customizations = {};
            
            fineTuningSection.style.display = 'block';
            
            updateCurrentTechCard('frontend', stack.frontend.tech);
            updateCurrentTechCard('backend', stack.backend.tech);
            updateCurrentTechCard('database', stack.database.tech);
            updateCurrentTechCard('deployment', stack.deployment.tech);
            updateCurrentTechCard('styling', stack.styling?.tech || 'Tailwind CSS');
            
            const additionalTools = stack.additionalTools || [];
            const additionalCurrent = additionalTools.find(t => !t.optional);
            updateCurrentTechCard('additional', additionalCurrent ? additionalCurrent.tech : 'None Selected');
            
            populateAlternativeCards('frontend', stack.frontend);
            populateAlternativeCards('backend', stack.backend);
            populateAlternativeCards('database', stack.database);
            populateAlternativeCards('deployment', stack.deployment);
            populateStylingCards('styling', stack.styling);
            populateAdditionalToolsCards('additional', additionalTools);
            
            updateCustomizationSummary();
            setupHoverListeners();
        };

        const updateCurrentTechCard = (category, techName) => {
            const card = document.getElementById(`current-${category}-card`);
            if (card) {
                const nameEl = card.querySelector('.tech-name');
                if (nameEl) nameEl.textContent = techName;
            }
        };

        const populateAlternativeCards = (category, techDetail) => {
            const container = document.getElementById(`${category}-alternatives`);
            if (!container) return;
            container.innerHTML = '';
            
            if (techDetail.alternatives && Array.isArray(techDetail.alternatives)) {
                techDetail.alternatives.forEach((alt, index) => {
                    const card = createAlternativeCard(category, alt, index);
                    container.appendChild(card);
                });
            }
        };

        const createAlternativeCard = (category, alternative, index) => {
            const card = document.createElement('div');
            card.className = 'alternative-card';
            card.dataset.category = category;
            card.dataset.tech = alternative.tech;
            card.dataset.index = index;
            
            const difficultyClass = `difficulty-${alternative.difficulty}`;
            const difficultyEmoji = alternative.difficulty === 'easier' ? '✅' : alternative.difficulty === 'harder' ? '⚠️' : '🔄';
            const difficultyText = alternative.difficulty.charAt(0).toUpperCase() + alternative.difficulty.slice(1);
            
            card.innerHTML = `
                <div class="alternative-header">
                    <div class="alternative-tech-name">${alternative.tech}</div>
                    <div class="difficulty-badge ${difficultyClass}">
                        <span>${difficultyEmoji}</span>
                        <span>${difficultyText}</span>
                    </div>
                </div>
                <div class="alternative-reasoning">${alternative.reasoning}</div>
            `;
            
            card.addEventListener('click', () => handleAlternativeCardClick(card, category, alternative));
            
            return card;
        };

        const populateStylingCards = (category, styling) => {
            const container = document.getElementById(`${category}-alternatives`);
            if (!container) return;
            container.innerHTML = '';
            
            if (styling && styling.alternatives && Array.isArray(styling.alternatives)) {
                styling.alternatives.forEach((alt, index) => {
                    const card = document.createElement('div');
                    card.className = 'alternative-card';
                    card.dataset.category = category;
                    card.dataset.tech = alt;
                    card.dataset.index = index;
                    
                    card.innerHTML = `
                        <div class="alternative-header">
                            <div class="alternative-tech-name">${alt}</div>
                            <div class="difficulty-badge difficulty-similar">
                                <span>🔄</span>
                                <span>Similar</span>
                            </div>
                        </div>
                        <div class="alternative-reasoning">Popular CSS framework alternative</div>
                    `;
                    
                    card.addEventListener('click', () => handleAlternativeCardClick(card, category, { tech: alt, reasoning: 'Alternative styling solution' }));
                    container.appendChild(card);
                });
            }
        };

        const populateAdditionalToolsCards = (category, tools) => {
            const container = document.getElementById(`${category}-alternatives`);
            if (!container) return;
            container.innerHTML = '';
            
            tools.forEach((tool, index) => {
                const card = document.createElement('div');
                card.className = 'alternative-card';
                card.dataset.category = category;
                card.dataset.tech = tool.tech;
                card.dataset.index = index;
                
                card.innerHTML = `
                    <div class="alternative-header">
                        <div class="alternative-tech-name">${tool.tech}</div>
                        ${tool.optional ? '<div class="difficulty-badge difficulty-similar"><span>📦</span><span>Optional</span></div>' : ''}
                    </div>
                    <div class="alternative-reasoning">${tool.reasoning}</div>
                `;
                
                card.addEventListener('click', () => handleAlternativeCardClick(card, category, tool));
                container.appendChild(card);
            });
        };

        const handleAlternativeCardClick = (clickedCard, category, alternative) => {
            const container = document.getElementById(`${category}-alternatives`);
            const allCards = container.querySelectorAll('.alternative-card');
            
            const isCurrentlySelected = clickedCard.classList.contains('selected');
            allCards.forEach(card => card.classList.remove('selected'));
            
            const currentCard = document.getElementById(`current-${category}-card`);

            if (isCurrentlySelected) {
                delete customizations[category];
                updateCurrentTechCard(category, getOriginalTech(category));
                if (currentCard) currentCard.style.borderColor = 'rgba(255, 107, 107, 0.4)';
            } else {
                clickedCard.classList.add('selected');
                const originalTech = getOriginalTech(category);
                customizations[category] = { from: originalTech, to: alternative.tech };
                updateCurrentTechCard(category, alternative.tech);
                if (currentCard) currentCard.style.borderColor = 'rgba(78, 205, 196, 0.6)';
            }
            
            updateCustomizationSummary();
        };

        const getOriginalTech = (category) => {
            if (!selectedStack) return '';
            switch(category) {
                case 'frontend': return selectedStack.frontend.tech;
                case 'backend': return selectedStack.backend.tech;
                case 'database': return selectedStack.database.tech;
                case 'deployment': return selectedStack.deployment.tech;
                case 'styling': return selectedStack.styling?.tech || 'Tailwind CSS';
                case 'additional': 
                    const additionalTools = selectedStack.additionalTools || [];
                    const additionalCurrent = additionalTools.find(t => !t.optional);
                    return additionalCurrent ? additionalCurrent.tech : 'None Selected';
                default: return '';
            }
        };

        const updateCustomizationSummary = () => {
            const listContainer = document.getElementById('customization-list');
            if (Object.keys(customizations).length === 0) {
                listContainer.innerHTML = '<p class="no-changes">No changes made yet. Your selected stack is ready to go!</p>';
                
                ['frontend', 'backend', 'database', 'deployment', 'styling', 'additional'].forEach(cat => {
                    const currentCard = document.getElementById(`current-${cat}-card`);
                    if (currentCard) {
                        currentCard.style.borderColor = 'rgba(255, 107, 107, 0.4)';
                    }
                });
            } else {
                listContainer.innerHTML = '';
                Object.entries(customizations).forEach(([category, change]) => {
                    const item = document.createElement('div');
                    item.className = 'customization-item';
                    item.innerHTML = `
                        <span class="change-label">${category.charAt(0).toUpperCase() + category.slice(1)}:</span>
                        <span class="change-value">${change.from} <span class="change-arrow">→</span> ${change.to}</span>
                    `;
                    listContainer.appendChild(item);
                });
            }
        };

        container.addEventListener('click', (e) => {
            const card = e.target.closest('.stack-card');
            if (card) {
                container.querySelectorAll('.stack-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                const selectedIndex = parseInt(card.dataset.stackIndex);
                initializeFineTuning(techOptions[selectedIndex]);
            }
        });

        // ✨ MODIFIED CODE BLOCK ✨
        generateBtn.addEventListener('click', () => {
            const selectedCard = container.querySelector('.stack-card.selected');
            if (!selectedCard) {
                alert('Please select a tech stack to proceed.');
                return;
            }
            
            generateBtn.disabled = true;
            generateBtn.innerHTML = 'Finalizing...';

            // Show an alert that the feature is in development
            setTimeout(() => {
                alert('Thanks for trying out the app! The final roadmap generation feature is currently in development and will be available soon.');
                generateBtn.disabled = false;
                generateBtn.innerHTML = 'Generate Final Roadmap 🚀';
            }, 750);
        });
        
        renderStackOptions(techOptions);
    }

    // --- Script for screen4.html (Final Roadmap) ---
    if (document.body.id === 'screen4-page') {
        const roadmapData = JSON.parse(localStorage.getItem('finalRoadmap'));
        const container = document.getElementById('final-roadmap-container');
        if (!roadmapData || !container) {
            container.innerHTML = `<p class="error-message">Could not load the final roadmap. Please go back and try again.</p>`;
            return;
        }

        const createCodeSnippet = (snippet) => {
            if (!snippet || !Prism.languages[snippet.language] || !snippet.code) return '';
            const highlightedCode = Prism.highlight(snippet.code, Prism.languages[snippet.language], snippet.language);
            return `
                <div class="code-snippet-container">
                    <p class="code-description">${snippet.description || ''}</p>
                    <pre><code class="language-${snippet.language}">${highlightedCode}</code></pre>
                </div>
            `;
        };

        const roadmapHtml = `
            <h1 class="main-title">Roadmap: <span>${roadmapData.projectName}</span></h1>
            <div class="roadmap-section">
                <h2>1. Project Setup & Installation</h2>
                <div class="setup-steps">
                    <pre><code class="language-bash">${roadmapData.setupSteps.join('\n')}</code></pre>
                </div>
            </div>
            <div class="roadmap-section">
                <h2>2. Feature Implementation Plan</h2>
                ${roadmapData.featurePlan.map((item, index) => `
                    <div class="feature-item">
                        <h3>Feature ${index + 1}: ${item.feature}</h3>
                        <ol class="implementation-steps">
                            ${item.implementationSteps.map(step => `<li>${step}</li>`).join('')}
                        </ol>
                        ${item.codeSnippets ? item.codeSnippets.map(createCodeSnippet).join('') : ''}
                    </div>
                `).join('')}
            </div>
             <div class="roadmap-section">
                <h2>3. Next Steps</h2>
                <ul class="next-steps-list">
                    ${roadmapData.nextSteps.map(step => `<li>${step}</li>`).join('')}
                </ul>
            </div>
            <footer class="text-center mt-5">
                <a href="form.html" class="resubmit-btn">Start a New Project</a>
            </footer>
        `;
        container.innerHTML = roadmapHtml;
        Prism.highlightAll();
        setupHoverListeners();
    }
});