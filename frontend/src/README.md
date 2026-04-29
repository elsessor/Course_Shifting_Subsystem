# Frontend Source Structure

## Folders Overview

### `/auth`
Authentication-related components
- `SignIn.tsx` - Sign in form component
- `SignUp.tsx` - Sign up form component

### `/components`
Reusable React components organized by category
- `common/` - Generic UI components (buttons, inputs, cards)
- `forms/` - Form-specific components
- `layouts/` - Layout wrapper components
- `modals/` - Modal dialog components

### `/pages`
Page-level components representing routes
- `AdminDashboard.tsx` - Admin portal interface
- `StudentDashboard.tsx` - Student portal interface

### `/services`
API integration and business logic
- `api.ts` - Raw API client functions
- `applicationService.ts` - Application-specific service layer
- `index.ts` - Service exports

### `/utils`
Helper functions and utilities
- `formatters.ts` - Date/time formatting functions
- `statusHelpers.ts` - Status label and styling utilities
- `index.ts` - Utility exports

### `/constants`
Application constants and mock data
- `mockData.ts` - Mock users, programs, and test data
- `index.ts` - Constant exports

### `/types`
TypeScript type definitions
- `types.ts` - Shared interfaces and types

### `/context`
React Context for state management (ready for implementation)

### `/hooks`
Custom React hooks (ready for implementation)

### `/stores`
State management stores like Zustand/Redux (ready for implementation)

### `/lib`
Third-party library utilities and wrappers (ready for implementation)

## File Organization Best Practices

1. **Import from index files** - Use `import { functionName } from "@/utils"` instead of `import { functionName } from "@/utils/formatters.ts"`

2. **Services layer** - All API calls go through `services/` for better maintainability

3. **Constants** - Mock data and configuration live in `constants/`

4. **Type safety** - Keep all types in `types.ts` or organize by feature

5. **Components** - Group related components in `components/` subdirectories

## Usage Examples

```typescript
// Import utilities
import { formatDate, statusLabel } from "@/utils";

// Import constants
import { currentStudent, programCatalog } from "@/constants";

// Import services
import { applicationService } from "@/services";

// Use in component
const formatted = formatDate(date);
```
