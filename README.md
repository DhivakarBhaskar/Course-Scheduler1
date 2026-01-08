# Course Schedule Planner

A modern web-based application for analyzing course schedules, detecting timing conflicts, and generating valid schedule combinations. Built with a dark blue theme and glowing green accents.

## Features

- **Student Login System**: Secure login with reference number storage
- **Text Input Parser**: Paste course details in a single preview box - automatically extracts:
  - Course names
  - Sections and departments
  - Mentor names
  - Days and timings
  - Date ranges

- **Smart Conflict Detection**: Automatically detects when the same mentor has overlapping timings across different course sections

- **Flexible Filtering**:
  - **Course Filter**: Select which courses to include in schedule generation
  - **Day Filter**: Block specific days (Monday-Saturday) to avoid classes on those days
  - **Mentor Filter**: Select preferred mentors organized by course/subject

- **Schedule Generation**: Generates all possible valid schedule combinations based on your filters

- **Conflict Reporting**: Clearly shows which schedules have conflicts and why

## How to Open

1. Open the `login.html` file in your browser (double-click or drag into the browser).
2. After successful login, you will be automatically redirected to `index.html`.
3. No backend/server is required; everything runs in the browser.

## Usage

1. **Login**: Enter your reference number on the login page
2. **Enter Course Details**: Paste your course information in the preview box
3. **Parse & Analyze**: Click to extract all course information
4. **Set Filters**: 
   - Select courses you want to include
   - Block days you don't want classes
   - Select preferred mentors (organized by course)
5. **Generate Schedules**: View all possible schedule combinations with conflict analysis

## Input Format

```
Course Name: X credits
Section, Department - Mentor Name
Date: DD-MM-YYYY to DD-MM-YYYY
Day: HH:MM - HH:MM HH:MM - HH:MM
```

## Design

- **Theme**: Dark blue background (#0a0e27) with glowing green accents (#00ff96)
- **Modern UI**: Glassmorphism effects, smooth animations, and glowing elements
- **Responsive**: Works on desktop and mobile devices

## Built By

**Dhivakar**

---

## License

MIT
