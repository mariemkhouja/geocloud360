# GeoCloud360

### Full-Stack GSM Infrastructure Management Platform

GeoCloud360 is a full-stack web platform developed as a final-year engineering project at **SOTETEL**.

The application centralizes the management and monitoring of GSM infrastructure through interactive maps, role-based dashboards, intervention tracking and AI-assisted image analysis.

It combines a **React + TypeScript frontend**, a **Django REST API backend**, geospatial data management with **PostgreSQL/PostGIS**, and computer vision capabilities using **YOLO**.

---

## Key Features

* Secure authentication with JWT
* Role-based access control for Admin and Technician users
* GSM site inventory management
* Equipment and infrastructure structure management
* Intervention tracking and status management
* Interactive GSM site visualization using maps
* Messaging system
* User notifications
* Dashboard and activity monitoring
* AI-assisted image analysis
* Automatic detection of GSM infrastructure elements using YOLO

---

## Technical Highlights

### Frontend

* React
* TypeScript
* Vite
* Axios
* React Router
* Leaflet

The frontend provides responsive role-based interfaces, dashboards, forms and interactive geographical visualization of GSM sites.

### Backend

* Python
* Django
* Django REST Framework
* JWT Authentication
* REST APIs

The backend exposes REST APIs used by the frontend for authentication, GSM infrastructure management, interventions, messaging and notifications.

### Database & GIS

* PostgreSQL
* PostGIS

PostGIS is used to support geographical information and GSM site visualization.

### Artificial Intelligence

* YOLO
* OpenCV
* Python

The platform includes an AI-assisted image analysis feature capable of detecting GSM infrastructure elements from uploaded images.

---

## Architecture

```text
GeoCloud360
│
├── geocloud360-frontend
│   ├── React
│   ├── TypeScript
│   ├── Vite
│   └── Leaflet
│
├── geocloud360-backend
│   ├── Django
│   ├── Django REST Framework
│   ├── PostgreSQL / PostGIS
│   └── JWT Authentication
│
└── AI Module
    ├── YOLO
    ├── OpenCV
    └── Python
```

---

## Main Functional Areas

### GSM Site Management

Users can manage GSM sites and their associated infrastructure data through dedicated interfaces.

### Interactive Mapping

Site locations can be visualized geographically through an interactive map powered by Leaflet and geospatial data stored with PostGIS.

### Intervention Management

The platform supports the management and tracking of technical interventions associated with GSM infrastructure.

### Role-Based Dashboards

Different interfaces and permissions are provided depending on the authenticated user's role.

### Messaging & Notifications

Users can communicate through the platform and receive notifications related to system activities.

### AI-Assisted Analysis

Uploaded infrastructure images can be analyzed using a YOLO computer vision model to assist with equipment identification.

---

## Project Structure

```text
geocloud360/
│
├── geocloud360-frontend/
├── geocloud360-backend/
├── README.md
└── .gitignore
```

---

## Security

Sensitive and private project information is intentionally excluded from this public repository.

The repository does not contain:

* Environment variables
* Database files
* Uploaded user media
* Credentials
* Confidential company information

---

## Project Context

GeoCloud360 was developed as a final-year engineering project with the objective of designing an end-to-end software solution combining:

**Full-Stack Development · REST APIs · GIS · Database Management · Authentication · Computer Vision**

The project demonstrates the implementation of a complete application, from frontend interfaces and backend APIs to geospatial data management and AI integration.
