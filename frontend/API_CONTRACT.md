# NearNest frontend API integration notes

The frontend currently runs against browser-local demo services in `src/services.ts` and sample property data in `src/data.ts`. Replace the service implementations with `fetch` calls when the backend is ready; keep components independent of endpoint details.

## Proposed endpoints

| Method | Endpoint | Purpose | Expected response |
| --- | --- | --- | --- |
| `GET` | `/api/properties` | List, search and filter PGs | `Property[]` |
| `GET` | `/api/properties/:id` | Property detail | `Property` |
| `POST` | `/api/auth/login` | Sign in | `{ token, user }` |
| `POST` | `/api/auth/register` | Create tenant/owner account | `{ token, user }` |
| `GET` | `/api/me/wishlist` | Current user's saved PG IDs | `{ propertyIds: string[] }` |
| `PUT` | `/api/me/wishlist/:propertyId` | Save a property | `{ propertyIds: string[] }` |
| `DELETE` | `/api/me/wishlist/:propertyId` | Remove a saved property | `{ propertyIds: string[] }` |
| `POST` | `/api/enquiries` | Request a visit | `Enquiry` |
| `GET` | `/api/owner/properties` | Owner's listings | `Property[]` |
| `POST` | `/api/owner/properties` | Create a listing | `Property` |
| `PATCH` | `/api/owner/properties/:id` | Edit listing / beds | `Property` |
| `DELETE` | `/api/owner/properties/:id` | Remove a listing | `204 No Content` |
| `GET` | `/api/owner/enquiries` | Owner's enquiries | `Enquiry[]` |
| `PATCH` | `/api/owner/enquiries/:id` | Update enquiry status | `Enquiry` |

## Shared data expectations

- Property fields used by the UI: `id`, `name`, `locality`, `nearby`, `room`, `gender`, `rent`, `deposit`, `distance`, `availability`, `amenities`, `image`, `images`, `description`, `beds`, and `food`.
- Rent and deposit values are integer INR amounts. The UI formats them with `en-IN` grouping.
- Enquiry creation accepts `{ propertyId, phone, room, moveIn }`; the server should associate the authenticated owner and provide a status and timestamp.
- Authentication should return a user role (`tenant` or `owner`) and an expiring token. The current login screen is a local-only demo and does not provide access control.
- Do not expose verification status, owner identity, or property ratings unless the backend supplies verified values.

The API paths above are integration proposals; they are not implemented by the separate backend yet.
