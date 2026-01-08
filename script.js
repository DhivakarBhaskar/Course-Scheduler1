// Data structures
let parsedData = [];
let selectedCourses = new Set();
let blockedDays = new Set();
let selectedMentors = new Set();

// Days of the week (excluding Sunday)
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Parse the input text
function parseInput(text) {
    const courses = [];
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);
    
    let currentCourse = null;
    let currentSection = null;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Check if it's a course title (contains "credits")
        // Also check for patterns like "Course Name: X credits" or "Course Name X credits"
        if (line.includes('credits')) {
            // Extract course name and credits - handle both "Course: X credits" and "Course X credits" formats
            let courseName = '';
            let credits = 0;
            
            // Extract credits value
            const creditMatch = line.match(/(\d+)\s*credits/i);
            if (creditMatch) {
                credits = parseInt(creditMatch[1], 10);
            }
            
            if (line.includes(':')) {
                courseName = line.split(':')[0].trim();
            } else {
                // Handle format without colon: "Course Name 3 credits"
                const match = line.match(/^(.+?)\s+\d+\s+credits$/i);
                if (match) {
                    courseName = match[1].trim();
                } else {
                    courseName = line.replace(/\d+\s*credits/i, '').trim();
                }
            }
            
            if (courseName) {
                currentCourse = {
                    name: courseName,
                    credits: credits,
                    sections: []
                };
                courses.push(currentCourse);
                currentSection = null; // Reset section when new course starts
            }
            continue;
        }
        
        // Check if it's a section line (format: "3P3-1, EEE - MENTOR NAME" or "4Q3-1, EEE - Narendiran S")
        // More flexible pattern to handle various formats
        const sectionMatch = line.match(/^(\d+[A-Z]\d+-\d+),\s*([A-Z]+)\s*-\s*(.+)$/i);
        if (sectionMatch) {
            // If no current course exists, create a default one
            if (!currentCourse) {
                currentCourse = {
                    name: 'Unnamed Course',
                    sections: []
                };
                courses.push(currentCourse);
            }
            
            currentSection = {
                section: sectionMatch[1].trim(),
                department: sectionMatch[2].trim(),
                mentor: sectionMatch[3].trim(),
                dateRange: null,
                timings: {}
            };
            currentCourse.sections.push(currentSection);
            continue;
        }
        
        // Check if it's a date line
        if (line.startsWith('Date:')) {
            if (currentSection) {
                const dateMatch = line.match(/Date:\s*(\d{2}-\d{2}-\d{4})\s*to\s*(\d{2}-\d{2}-\d{4})/);
                if (dateMatch) {
                    currentSection.dateRange = {
                        start: dateMatch[1],
                        end: dateMatch[2]
                    };
                }
            }
            continue;
        }
        
        // Check if it's a day line with timings
        // Match day names (case-insensitive) followed by colon and timings
        const dayMatch = line.match(/^([A-Za-z]+day):\s*(.+)$/i);
        if (dayMatch && currentSection) {
            const day = dayMatch[1].trim();
            const timeString = dayMatch[2].trim();
            
            // Parse time slots (format: "HH:MM - HH:MM HH:MM - HH:MM")
            const timeSlots = [];
            const timePattern = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g;
            let match;
            
            while ((match = timePattern.exec(timeString)) !== null) {
                // Normalize time format to HH:MM
                const normalizeTime = (time) => {
                    const [h, m] = time.split(':');
                    return `${h.padStart(2, '0')}:${m}`;
                };
                
                timeSlots.push({
                    start: normalizeTime(match[1]),
                    end: normalizeTime(match[2])
                });
            }
            
            if (timeSlots.length > 0) {
                // If day already exists, append to it
                if (currentSection.timings[day]) {
                    currentSection.timings[day].push(...timeSlots);
                } else {
                    currentSection.timings[day] = timeSlots;
                }
            }
        }
    }
    
    // Remove courses with no sections
    return courses.filter(course => course.sections.length > 0);
}

// Convert time string to minutes for comparison
function timeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
}

// Check if two time slots overlap
function timeSlotsOverlap(slot1, slot2) {
    const start1 = timeToMinutes(slot1.start);
    const end1 = timeToMinutes(slot1.end);
    const start2 = timeToMinutes(slot2.start);
    const end2 = timeToMinutes(slot2.end);
    
    return (start1 < end2 && start2 < end1);
}

// Check if a mentor has timing conflicts across sections
function hasMentorConflict(sections) {
    const mentorTimings = {};
    
    // Group timings by mentor
    for (const section of sections) {
        const mentor = section.mentor;
        if (!mentorTimings[mentor]) {
            mentorTimings[mentor] = [];
        }
        
        for (const [day, slots] of Object.entries(section.timings)) {
            for (const slot of slots) {
                mentorTimings[mentor].push({
                    day,
                    ...slot,
                    section: section.section,
                    course: section.courseName
                });
            }
        }
    }
    
    // Check for overlaps for each mentor
    const conflicts = [];
    for (const [mentor, timings] of Object.entries(mentorTimings)) {
        for (let i = 0; i < timings.length; i++) {
            for (let j = i + 1; j < timings.length; j++) {
                if (timings[i].day === timings[j].day && 
                    timeSlotsOverlap(timings[i], timings[j])) {
                    conflicts.push({
                        mentor,
                        day: timings[i].day,
                        slot1: {
                            time: `${timings[i].start} - ${timings[i].end}`,
                            section: timings[i].section,
                            course: timings[i].course
                        },
                        slot2: {
                            time: `${timings[j].start} - ${timings[j].end}`,
                            section: timings[j].section,
                            course: timings[j].course
                        }
                    });
                }
            }
        }
    }
    
    return conflicts;
}

// Filter sections based on user preferences
function filterSections(sections) {
    return sections.filter(section => {
        // Check if course is selected
        if (selectedCourses.size > 0 && !selectedCourses.has(section.courseName)) {
            return false;
        }
        
        // Check if mentor is selected
        if (selectedMentors.size > 0 && !selectedMentors.has(section.mentor)) {
            return false;
        }
        
        // Check if any day is blocked
        const sectionDays = Object.keys(section.timings);
        if (sectionDays.some(day => blockedDays.has(day))) {
            return false;
        }
        
        return true;
    });
}

// Generate all possible schedule combinations
function generateSchedules(courses) {
    const schedules = [];
    
    // If no courses selected, show message
    if (selectedCourses.size === 0) {
        return [{
            sections: [],
            conflicts: [],
            isValid: false,
            reason: 'Please select at least one course to generate schedules.'
        }];
    }
    
    // Determine which courses must be scheduled (all selected)
    const requiredCourses = courses.filter(c => selectedCourses.has(c.name));
    
    // Gather sections for required courses and apply filters
    const sectionsByCourse = {};
    requiredCourses.forEach(course => {
        const filtered = filterSections(
            course.sections.map(sec => ({ ...sec, courseName: course.name }))
        );
        sectionsByCourse[course.name] = filtered;
    });
    
    // Check for courses with no available mentors/sections
    const unavailableCourse = requiredCourses.find(c => !sectionsByCourse[c.name] || sectionsByCourse[c.name].length === 0);
    if (unavailableCourse) {
        return [{
            sections: [],
            conflicts: [],
            isValid: false,
            reason: `No schedule found: all mentors for "${unavailableCourse.name}" are unavailable. Change course, mentor, or timing.`
        }];
    }
    
    const courseNames = requiredCourses.map(c => c.name);
    
    function generateCombinations(index, currentCombination) {
        if (index === courseNames.length) {
            const conflicts = hasMentorConflict(currentCombination);
            schedules.push({
                sections: [...currentCombination],
                conflicts: conflicts,
                isValid: conflicts.length === 0
            });
            return;
        }
        
        const courseName = courseNames[index];
        const sections = sectionsByCourse[courseName] || [];
        
        // Must choose exactly one section per course
        for (const section of sections) {
            currentCombination.push(section);
            generateCombinations(index + 1, currentCombination);
            currentCombination.pop();
        }
    }
    
    generateCombinations(0, []);
    
    // If no valid schedules and all combinations conflict, show clear message
    const hasValid = schedules.some(s => s.isValid);
    if (!hasValid) {
        return [{
            sections: [],
            conflicts: [],
            isValid: false,
            reason: 'No schedule found: mentor timings conflict across selected courses. Please change course, mentor, or timing.'
        }];
    }
    
    return schedules;
}

// Update total credits display
function updateTotalCredits(courses) {
    const totalCreditsDisplay = document.getElementById('totalCreditsDisplay');
    const totalCreditsValue = document.getElementById('totalCreditsValue');
    
    if (selectedCourses.size === 0) {
        totalCreditsDisplay.style.display = 'none';
        return;
    }
    
    let totalCredits = 0;
    courses.forEach(course => {
        if (selectedCourses.has(course.name) && course.credits) {
            totalCredits += course.credits;
        }
    });
    
    totalCreditsValue.textContent = totalCredits;
    totalCreditsDisplay.style.display = 'flex';
}

// Display summary of parsed courses
function displaySummary(courses) {
    const summarySection = document.getElementById('summarySection');
    const summaryContent = document.getElementById('summaryContent');
    
    if (courses.length === 0) {
        summarySection.style.display = 'none';
        return;
    }
    
    summarySection.style.display = 'block';
    summaryContent.innerHTML = '';
    
    courses.forEach((course, idx) => {
        const courseDiv = document.createElement('div');
        courseDiv.className = 'course-summary-item';
        courseDiv.innerHTML = `
            <div class="course-summary-header">
                <strong>${idx + 1}. ${course.name}</strong>
                <div style="display: flex; gap: 10px; align-items: center;">
                    ${course.credits ? `<span class="credits-badge">${course.credits} credits</span>` : ''}
                    <span class="section-count">${course.sections.length} section(s)</span>
                </div>
            </div>
            <div class="course-sections-list">
                ${course.sections.map(s => 
                    `<span class="section-badge">${s.section} - ${s.mentor}</span>`
                ).join('')}
            </div>
        `;
        summaryContent.appendChild(courseDiv);
    });
}

// Display filters
function displayFilters(courses) {
    // Course filter
    const courseFilter = document.getElementById('courseFilter');
    courseFilter.innerHTML = '';
    
    courses.forEach(course => {
        const item = document.createElement('div');
        item.className = 'checkbox-item';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `course-${course.name}`;
        checkbox.value = course.name;
        checkbox.checked = false; // Don't auto-select courses - let user choose
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                selectedCourses.add(course.name);
            } else {
                selectedCourses.delete(course.name);
            }
            updateTotalCredits(courses);
        });
        
        const label = document.createElement('label');
        label.htmlFor = `course-${course.name}`;
        label.innerHTML = `${course.name}${course.credits ? ` <span style="color: #00ff96; font-size: 0.9em;">(${course.credits} credits)</span>` : ''}`;
        
        item.appendChild(checkbox);
        item.appendChild(label);
        courseFilter.appendChild(item);
    });
    
    // Day filter
    const dayFilter = document.getElementById('dayFilter');
    dayFilter.innerHTML = '';
    
    DAYS.forEach(day => {
        const item = document.createElement('div');
        item.className = 'checkbox-item';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `day-${day}`;
        checkbox.value = day;
        checkbox.checked = blockedDays.has(day);
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                blockedDays.add(day);
            } else {
                blockedDays.delete(day);
            }
        });
        
        const label = document.createElement('label');
        label.htmlFor = `day-${day}`;
        label.textContent = `Block ${day}`;
        
        item.appendChild(checkbox);
        item.appendChild(label);
        dayFilter.appendChild(item);
    });
    
    // Mentor filter - organized by course/subject
    const mentorFilter = document.getElementById('mentorFilter');
    mentorFilter.innerHTML = '';
    
    // Build course to mentors mapping
    const courseToMentors = {};
    courses.forEach(course => {
        if (!courseToMentors[course.name]) {
            courseToMentors[course.name] = new Set();
        }
        course.sections.forEach(section => {
            courseToMentors[course.name].add(section.mentor);
        });
    });
    
    // Display mentors grouped by course
    courses.forEach(course => {
        const mentors = Array.from(courseToMentors[course.name]).sort();
        
        if (mentors.length === 0) return;
        
        // Create course header
        const courseHeader = document.createElement('div');
        courseHeader.className = 'mentor-course-header';
        courseHeader.textContent = course.name;
        mentorFilter.appendChild(courseHeader);
        
        // Create container for mentors in this course
        const mentorsContainer = document.createElement('div');
        mentorsContainer.className = 'mentor-course-group';
        
        mentors.forEach(mentor => {
            const item = document.createElement('div');
            item.className = 'checkbox-item';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `mentor-${course.name}-${mentor}`;
            checkbox.value = mentor;
            checkbox.checked = false; // Don't auto-select mentors
            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    selectedMentors.add(mentor);
                } else {
                    selectedMentors.delete(mentor);
                }
            });
            
            const label = document.createElement('label');
            label.htmlFor = `mentor-${course.name}-${mentor}`;
            label.textContent = mentor;
            
            item.appendChild(checkbox);
            item.appendChild(label);
            mentorsContainer.appendChild(item);
        });
        
        mentorFilter.appendChild(mentorsContainer);
    });
}

// Display results
function displayResults(schedules) {
    const container = document.getElementById('resultsContainer');
    container.innerHTML = '';
    
    if (schedules.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <h3>No schedules found</h3>
                <p>Try adjusting your filters or check your input data.</p>
            </div>
        `;
        return;
    }
    
    // Sort schedules: valid first, then by number of conflicts
    schedules.sort((a, b) => {
        if (a.isValid && !b.isValid) return -1;
        if (!a.isValid && b.isValid) return 1;
        return a.conflicts.length - b.conflicts.length;
    });
    
    schedules.forEach((schedule, index) => {
        const card = document.createElement('div');
        card.className = 'schedule-card';
        
        if (!schedule.isValid) {
            if (schedule.reason) {
                card.className += ' no-solution';
            } else {
                card.className += ' conflict';
            }
        }
        
        const header = document.createElement('div');
        header.className = 'schedule-header';
        
        const title = document.createElement('div');
        title.className = 'schedule-title';
        title.textContent = `Schedule ${index + 1}`;
        
        const badge = document.createElement('div');
        badge.className = 'schedule-badge';
        if (schedule.isValid) {
            badge.className += ' badge-valid';
            badge.textContent = '✓ Valid Schedule';
        } else if (schedule.reason) {
            badge.className += ' badge-no-solution';
            badge.textContent = '⚠ No Solution';
        } else {
            badge.className += ' badge-conflict';
            badge.textContent = `⚠ ${schedule.conflicts.length} Conflict(s)`;
        }
        
        header.appendChild(title);
        header.appendChild(badge);
        
        const details = document.createElement('div');
        details.className = 'schedule-details';
        
        if (schedule.sections.length === 0) {
            details.innerHTML = `<p style="color: #666; padding: 20px; text-align: center;">${schedule.reason || 'No sections selected'}</p>`;
        } else {
            schedule.sections.forEach(section => {
                const courseItem = document.createElement('div');
                courseItem.className = 'course-item';
                
                const courseName = document.createElement('div');
                courseName.className = 'course-name';
                courseName.textContent = section.courseName;
                
                const mentorInfo = document.createElement('div');
                mentorInfo.className = 'mentor-info';
                mentorInfo.textContent = `${section.section}, ${section.department} - ${section.mentor}`;
                
                const timingList = document.createElement('div');
                timingList.className = 'timing-list';
                
                Object.entries(section.timings).forEach(([day, slots]) => {
                    slots.forEach(slot => {
                        const timingBadge = document.createElement('span');
                        timingBadge.className = 'timing-badge';
                        timingBadge.textContent = `${day}: ${slot.start} - ${slot.end}`;
                        timingList.appendChild(timingBadge);
                    });
                });
                
                courseItem.appendChild(courseName);
                courseItem.appendChild(mentorInfo);
                courseItem.appendChild(timingList);
                details.appendChild(courseItem);
            });
        }
        
        // Display conflicts if any
        if (schedule.conflicts.length > 0) {
            const conflictDiv = document.createElement('div');
            conflictDiv.className = 'conflict-details';
            
            const conflictTitle = document.createElement('h4');
            conflictTitle.textContent = 'Timing Conflicts:';
            conflictDiv.appendChild(conflictTitle);
            
            schedule.conflicts.forEach(conflict => {
                const conflictItem = document.createElement('div');
                conflictItem.className = 'conflict-item';
                conflictItem.innerHTML = `
                    <strong>${conflict.mentor}</strong> has overlapping timings on <strong>${conflict.day}</strong>:<br>
                    • ${conflict.slot1.course} (${conflict.slot1.section}): ${conflict.slot1.time}<br>
                    • ${conflict.slot2.course} (${conflict.slot2.section}): ${conflict.slot2.time}
                `;
                conflictDiv.appendChild(conflictItem);
            });
            
            details.appendChild(conflictDiv);
        }
        
        card.appendChild(header);
        card.appendChild(details);
        container.appendChild(card);
    });
}

// Event listeners
document.getElementById('parseBtn').addEventListener('click', () => {
    const text = document.getElementById('previewBox').value.trim();
    
    if (!text) {
        alert('Please enter course details in the preview box.');
        return;
    }
    
    try {
        parsedData = parseInput(text);
        
        // Debug: log parsed data
        console.log('Parsed courses:', parsedData);
        parsedData.forEach((course, idx) => {
            console.log(`Course ${idx + 1}: ${course.name} - ${course.sections.length} sections`);
        });
        
        if (parsedData.length === 0) {
            alert('Could not parse any course data. Please check the format.\n\nMake sure each course starts with a line containing "credits".');
            return;
        }
        
        // Clear previous selections
        selectedCourses.clear();
        selectedMentors.clear();
        blockedDays.clear();
        
        // Don't auto-select courses - let user choose
        // Clear previous selections
        selectedCourses.clear();
        
        displayFilters(parsedData);
        displaySummary(parsedData);
        updateTotalCredits(parsedData);
        
        const totalSections = parsedData.reduce((sum, c) => sum + c.sections.length, 0);
        const message = `Successfully parsed ${parsedData.length} course(s) with ${totalSections} total sections.\n\nCourses found:\n${parsedData.map(c => `• ${c.name} (${c.sections.length} sections)`).join('\n')}`;
        alert(message);
    } catch (error) {
        alert('Error parsing input: ' + error.message);
        console.error('Parse error:', error);
        console.error('Input text:', text);
    }
});

document.getElementById('generateBtn').addEventListener('click', () => {
    if (parsedData.length === 0) {
        alert('Please parse the course data first.');
        return;
    }
    
    try {
        const schedules = generateSchedules(parsedData);
        displayResults(schedules);
    } catch (error) {
        alert('Error generating schedules: ' + error.message);
        console.error(error);
    }
});

// Load sample data
document.getElementById('loadSampleBtn').addEventListener('click', () => {
    const sampleData = `Basic Electrical, Electronics and Measurement Engineering: 3 credits

3P3-1, EEE - ROHINI G
Date: 05-11-2025 to 27-12-2025
Monday: 10:00 - 11:00 11:00 - 12:00
Tuesday: 10:00 - 11:00 11:00 - 12:00
Wednesday: 10:00 - 11:00 11:00 - 12:00

3T2-1, EEE - LOGESH K
Date: 05-11-2025 to 27-12-2025
Monday: 10:00 - 11:00 11:00 - 12:00
Saturday: 08:00 - 09:00 09:00 - 10:00
Tuesday: 13:00 - 14:00 14:00 - 15:00

3W2-1, EEE - NARESH V
Date: 05-11-2025 to 27-12-2025
Friday: 15:00 - 16:00 16:00 - 17:00
Monday: 15:00 - 16:00 16:00 - 17:00
Wednesday: 08:00 - 09:00 09:00 - 10:00

3V1-2, EEE - NARESH V
Date: 05-11-2025 to 27-12-2025
Monday: 08:00 - 09:00 09:00 - 10:00
Thursday: 13:00 - 14:00 14:00 - 15:00
Wednesday: 15:00 - 16:00 16:00 - 17:00

3X3-1, EEE - DAYANIDHY M
Date: 05-11-2025 to 27-12-2025
Monday: 08:00 - 09:00 09:00 - 10:00
Thursday: 08:00 - 09:00 09:00 - 10:00 13:00 - 14:00 14:00 - 15:00

4Q3-1, EEE - Narendiran S
Date: 05-11-2025 to 27-12-2025
Friday: 08:00 - 09:00 09:00 - 10:00
Monday: 13:00 - 14:00 14:00 - 15:00
Tuesday: 10:00 - 11:00 11:00 - 12:00

3R1-1, EEE - ROHINI G
Date: 05-11-2025 to 27-12-2025
Friday: 10:00 - 11:00 11:00 - 12:00
Tuesday: 15:00 - 16:00 16:00 - 17:00
Wednesday: 15:00 - 16:00 16:00 - 17:00

3Z2-1, EEE - DAYANIDHY M
Date: 05-11-2025 to 27-12-2025
Saturday: 08:00 - 09:00 09:00 - 10:00 13:00 - 14:00 14:00 - 15:00
Tuesday: 10:00 - 11:00 11:00 - 12:00

4I4-1, EEE - MUTHUVEL P
Date: 05-11-2025 to 27-12-2025
Thursday: 08:00 - 09:00 09:00 - 10:00 15:00 - 16:00 16:00 - 17:00
Wednesday: 08:00 - 09:00 09:00 - 10:00

3R3-1, EEE - LOGESH K
Date: 05-11-2025 to 27-12-2025
Saturday: 10:00 - 11:00 11:00 - 12:00
Thursday: 13:00 - 14:00 14:00 - 15:00 15:00 - 16:00 16:00 - 17:00

4E5-1, EEE - MUTHUVEL P
Date: 05-11-2025 to 27-12-2025
Friday: 10:00 - 11:00 11:00 - 12:00
Saturday: 08:00 - 09:00 09:00 - 10:00 10:00 - 11:00 11:00 - 12:00`;

    document.getElementById('previewBox').value = sampleData;
});

