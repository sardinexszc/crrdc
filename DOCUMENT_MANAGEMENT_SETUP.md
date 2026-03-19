# Document Management System - Setup Instructions

## Overview
Complete document tracking and management system with:
- CRUD operations (Create, Read, Update, Delete)
- List and Grid view
- Advanced search and filtering by category and status
- Data redundancy detection for duplicate documents
- Admin-only access
- Google Drive link integration
- Uploader information tracking (admin who uploaded)
- Timestamp tracking

## Database Setup

Run this SQL in your Supabase SQL Editor to create the documents table:

```sql
CREATE TABLE public.documents (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  document_name character varying NOT NULL,
  document_label character varying NOT NULL,
  document_category character varying NOT NULL,
  document_date date,
  confidentiality_level character varying DEFAULT 'internal' NOT NULL,
  status character varying DEFAULT 'pending'::character varying,
  file_link text,
  file_links jsonb DEFAULT '[]'::jsonb,
  drive_files_meta jsonb DEFAULT '[]'::jsonb,
  submitted_by character varying,
  uploader_info jsonb NOT NULL,
  notes text,
  hash character varying NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT documents_pkey PRIMARY KEY (id)
);

CREATE INDEX documents_document_category_idx ON public.documents(document_category);
CREATE INDEX documents_document_date_idx ON public.documents(document_date);
CREATE INDEX documents_confidentiality_level_idx ON public.documents(confidentiality_level);
CREATE INDEX documents_status_idx ON public.documents(status);
CREATE INDEX documents_hash_idx ON public.documents(hash);
CREATE INDEX documents_created_at_idx ON public.documents(created_at);
```

## Features

### 1. Document Categories
- **ISO Documents** - Standards and compliance documents
- **Employee Leave** - Leave requests (Vacation, Sick, Forced, Wellness, Maternity, Paternity)
- **SPMS Documents** - Strategic Planning & Monitoring System documents
- **Procurement** - Purchase orders, invoices, and procurement documents
- **Project Documents** - Project proposals, updates, and completion files
- **Legal Documents** - MOAs, contracts, and compliance files
- **Financial Documents** - Budget and financial reports
- **Custom** - User-defined category name

### 2. Document Labels
Varies by category:
- ISO Documents: Manual, Procedure, Work Instruction, Form, Record
- Employee Leave: Vacation, Sick, Forced, Wellness, Maternity, Paternity
- SPMS Documents: IPCR, OPCR, Performance Review, Target Sheet, Evaluation
- Procurement: Purchase Request, Purchase Order, Quotation, Invoice, Acceptance Report
- Project Documents: Proposal, Progress Report, Terminal Report, Work Plan, Monitoring Sheet
- Legal Documents: MOA, Contract, Memorandum, Compliance Certificate, Affidavit
- Financial Documents: Budget Plan, Disbursement, Liquidation, Financial Statement, Audit Report
- Custom: General (or user-entered label)

### 3. Document Status
- **Pending** - Document awaiting review
- **Approved** - Document has been approved
- **Archived** - Document has been archived

### 4. Key Fields
- **Document Name** - Name/title of the document (required)
- **Document Category** - Classification of document (required)
- **Document Label** - Specific label/type of document (required)
- **Document Date** - Effective/relevant date of the document
- **Confidentiality** - One of: Public, Internal, Confidential, Restricted
- **Status** - Current status
- **File Link(s)** - Single fallback link plus optional multi-file Drive links
- **Submitted By** - Name/ID of employee who submitted
- **Uploader Info** - JSON object with admin details:
  - `admin_id` - UUID of admin who uploaded
  - `admin_name` - Full name of admin
  - `admin_email` - Email of admin
- **Notes** - Additional remarks about the document
- **Hash** - Auto-generated hash for duplicate detection

### 5. Search & Filter
- **Search**: Full-text search across document name and label
- **Filter by Category**: Narrow results by document category
- **Filter by Status**: Show documents by status
- **Combined Filtering**: Use multiple filters together

### 6. Data Redundancy Detection
- Automatically generates a hash based on document name, label, and category
- Warns users when attempting to create a document with similar attributes
- Helps prevent duplicate entries
- Users can choose to proceed despite warnings

### 7. View Options
- **List View**: Tabular format with all information
- **Grid View**: Card-based layout for better visual scanning
- Toggle between views with buttons at the top

## UI/UX Details

### List View
- All documents in a table format
- Shows: Name, Label, Category, Status, Uploaded By, Date, Actions
- Color-coded status badges:
  - Green for Approved
  - Yellow for Pending
  - Gray for Archived

### Grid View
- Card-based layout
- Shows: Name, Label, Category, Status, Notes
- Uploader and date information
- Quick action buttons

### Modal Form
- Create or edit documents
- Dynamic document label suggestions based on category selection
- Document date and confidentiality controls for metadata quality
- Full attachment management (add multiple, remove one, clear all, replace via re-upload)
- Document uploads are stored in a dedicated Drive root with Year/Category folders
- Validation for required fields
- Duplicate detection warning

## Google Drive Folder Structure (Document Module)
- Root: **Documents Web App - Year**
- Year folder: based on `document_date` year (fallback to current year if empty/invalid)
- Category subfolder: based on `document_category` (or custom category)
- Final path example: `Documents Web App - Year / 2026 / Procurement / ...files`

### Migration of Old Files
- Use the **Migrate Old Files** button in Document Management to move legacy files into the new Year/Category structure.
- This is a safe rollout: existing file links remain valid (same Drive file IDs are moved, not recreated).

## Access Control
Currently set up for **Admin Only**:
- Only users with admin role can access the page
- All users who access it can view, create, edit, and delete documents
- (Future: Can be modified to add role-based access if needed)

## Future Enhancements
1. Approval workflow for documents
2. Audit logs for document changes
3. Document versioning
4. Advanced analytics and reporting
5. Email notifications for document status changes
6. Role-based access control (different permissions for different roles)

## File Locations
- Main page: `/app/(authenticated)/document-management/page.tsx`
- Sidebar: Updated to include Document Management link
- Database: SQL added to `crrdc.sql`

## Testing
1. Navigate to the authenticated area
2. Click "Documents" in the sidebar
3. Try creating a new document
4. Test search and filter functionality
5. Switch between List and Grid views
6. Edit and delete documents to test full CRUD operations
