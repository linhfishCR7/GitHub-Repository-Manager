# GitHub Repository Management System

A modern, feature-rich web application for managing your GitHub repositories with ease. Built with vanilla JavaScript, jQuery, and Bootstrap 5.

![GitHub Repo Manager](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

## 🚀 Features

### Core Functionality
- **Repository Management**: View all your GitHub repositories in one place
- **Create Repositories**: Create new repositories directly from the application
- **Advanced Search**: Search repositories by name, description, or language
- **Smart Filtering**: Filter by visibility (public/private)
- **Flexible Sorting**: Sort by name, creation date, update date, stars, or size
- **Bulk Operations**: Perform actions on multiple repositories at once

### Repository Creation
- ✨ Create repositories with full configuration options
- 📝 Set name, description, and visibility (public/private)
- 📄 Initialize with README file
- 🚫 Add .gitignore template (Node, Python, Java, Ruby, Go, and more)
- ⚖️ Add license (MIT, Apache, GPL, BSD, and more)
- ✅ Real-time name validation
- 🔗 Direct link to newly created repository on GitHub

### Individual Repository Actions
- ✅ Delete repository
- ✅ Change visibility (public ↔ private)
- ✅ Enable/disable GitHub Pages
- ✅ Quick view on GitHub

### Bulk Actions
- 🗑️ Bulk delete repositories
- 🔒 Bulk change to private
- 🔓 Bulk change to public

### Additional Features
- 📊 Real-time API rate limit monitoring
- 📥 Export repository data to JSON
- 🌙 Dark mode support
- 📱 Responsive design (mobile-friendly)
- 💾 Token persistence options (sessionStorage/localStorage)
- 🎨 Modern, intuitive UI with Bootstrap 5
- ⚙️ Customizable display settings
  - List view (full details)
  - Grid view (card layout)
  - Compact view (minimal information)
- 📄 Pagination support
  - Enable/disable pagination
  - Configurable items per page (10, 25, 50, 100)
  - Smart page navigation controls

## 🛠️ Technology Stack

- **HTML5**: Semantic markup
- **CSS3**: Custom styles with CSS variables for theming
- **JavaScript (ES6+)**: Modern JavaScript features
- **jQuery 3.7.1**: DOM manipulation and AJAX
- **Bootstrap 5.3.2**: Responsive UI framework
- **Bootstrap Icons**: Icon library
- **GitHub REST API v3**: Repository management

## 📋 Prerequisites

Before using this application, you need:

1. A GitHub account
2. A GitHub Personal Access Token (PAT) with the following scopes:
   - `repo` - Full control of private repositories
   - `delete_repo` - Delete repositories
   - `admin:repo_hook` - Full control of repository hooks (for GitHub Pages)

### Creating a GitHub Personal Access Token

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Click "Generate new token" (classic)
3. Give your token a descriptive name
4. Select the required scopes mentioned above
5. Click "Generate token"
6. **Important**: Copy the token immediately (you won't be able to see it again!)

## 🚀 Getting Started

### Installation

1. Clone or download this repository:
```bash
git clone https://github.com/yourusername/repository-github-management-system.git
cd repository-github-management-system
```

2. Open `index.html` in your web browser:
```bash
# On Windows
start index.html

# On macOS
open index.html

# On Linux
xdg-open index.html
```

Or simply drag and drop `index.html` into your browser.

### Usage

1. **Login**: Enter your GitHub Personal Access Token
   - Check "Remember me" to save the token in localStorage (persists across sessions)
   - Leave unchecked to use sessionStorage (cleared when tab closes)

2. **View Repositories**: Your repositories will load automatically

3. **Create New Repository**:
   - Click the "New Repository" button
   - Fill in repository details (name is required)
   - Set visibility (public or private)
   - Choose initialization options:
     - Add README file (recommended)
     - Select .gitignore template for your language
     - Choose a license for your project
   - Click "Create Repository"
   - Repository list refreshes automatically

4. **Search & Filter**:
   - Use the search box to find repositories
   - Filter by visibility (all/public/private)
   - Sort by various criteria

5. **Individual Actions**:
   - Click the action buttons on each repository card
   - Confirm destructive actions when prompted

6. **Bulk Actions**:
   - Select repositories using checkboxes
   - Use "Select All" to select all visible repositories
   - Click bulk action buttons to perform operations

7. **Export Data**: Click the "Export" button to download repository data as JSON

8. **Customize Display**:
   - Click the "Settings" button to open display preferences
   - Choose between List, Grid, or Compact view
   - Enable pagination and set items per page
   - Settings are saved automatically

## 🔒 Security Best Practices

### Token Storage
- **sessionStorage (Recommended)**: Token is cleared when the browser tab is closed
- **localStorage**: Token persists across sessions (convenient but less secure)
- Never share your token or commit it to version control
- Tokens are never logged or exposed in error messages

### Token Security
- The application sanitizes tokens in logs (shows only first/last 4 characters)
- Tokens are validated before use
- Clear your token when using shared computers

### API Rate Limiting
- GitHub API allows 5,000 requests per hour for authenticated users
- The app displays remaining rate limit in the navigation bar
- Bulk operations include delays to prevent rate limit issues

## 📁 Project Structure

```
repository-github-management-system/
├── index.html          # Main HTML file
├── css/
│   └── styles.css     # Custom styles and dark mode
├── js/
│   ├── app.js         # Main application logic
│   ├── auth.js        # Authentication & token management
│   ├── github-api.js  # GitHub API service
│   ├── settings.js    # Settings management
│   └── ui.js          # UI utilities (toasts, modals, etc.)
└── README.md          # This file
```

## 🎨 Customization

### Dark Mode
- Toggle dark mode using the button in the navigation bar
- Preference is saved in localStorage

### Display Settings
- Access settings via the "Settings" button
- **Display Modes:**
  - **List View**: Full repository details with all metadata
  - **Grid View**: Card-based layout in a responsive grid
  - **Compact View**: Condensed list with minimal information
- **Pagination:**
  - Toggle pagination on/off
  - Choose items per page (10, 25, 50, 100)
  - Navigate with Previous/Next and page numbers
- All settings persist in localStorage

### Styling
- Modify `css/styles.css` to customize colors and appearance
- CSS variables are defined in `:root` for easy theming

## ⚠️ Important Notes

1. **Destructive Actions**: Delete operations cannot be undone. Always double-check before confirming.

2. **GitHub Pages**: 
   - Enabling Pages uses the 'main' branch by default
   - Some repositories may not support GitHub Pages
   - Check repository settings on GitHub for advanced Pages configuration

3. **Rate Limits**: 
   - Monitor the rate limit indicator in the navigation bar
   - If you hit the limit, wait until the reset time

4. **Archived Repositories**: 
   - Archived repositories cannot be modified
   - Action buttons are hidden for archived repos

## 🐛 Troubleshooting

### "Authentication failed"
- Verify your token is correct
- Ensure the token has the required scopes
- Check if the token has expired

### "Failed to load repositories"
- Check your internet connection
- Verify the token is still valid
- Check GitHub API status

### Rate limit errors
- Wait until the rate limit resets (shown in the UI)
- Reduce the frequency of operations

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

If you encounter any issues or have questions, please open an issue on GitHub.

## 🙏 Acknowledgments

- Built with [Bootstrap 5](https://getbootstrap.com/)
- Icons by [Bootstrap Icons](https://icons.getbootstrap.com/)
- Powered by [GitHub REST API](https://docs.github.com/en/rest)

---

**Note**: This application runs entirely in your browser. No data is sent to any server except GitHub's API.

