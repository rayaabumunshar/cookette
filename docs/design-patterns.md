# Cookette: design patterns and SOLID

We use two patterns, each for a problem we actually had: **Repository** (backend) and **Adapter** (mobile).

## 1. Repository

**Category:** architectural / structural (listed under Structural in the Phase 3 brief).

**Problem.** Ownership, visibility, duplicate and cascade-delete rules would be mixed with Mongoose calls, so no rule could be tested without a database.

**Why it fits.** Services depend on small interfaces; everything about MongoDB lives in one folder. Using an ODM alone is not this pattern. The interface boundary and two interchangeable implementations are.

**Where it is**

| Part | File |
|---|---|
| Interfaces | [types.ts](../backend/src/repositories/types.ts#L61-L115) |
| MongoDB implementations | [repositories/mongo](../backend/src/repositories/mongo), e.g. [MongoRecipeRepository](../backend/src/repositories/mongo/MongoRecipeRepository.ts#L43) |
| In-memory implementations | [repositories/memory](../backend/src/repositories/memory), e.g. [InMemoryRecipeRepository](../backend/src/repositories/memory/InMemoryRecipeRepository.ts#L29) |
| Wiring | [container.ts](../backend/src/container.ts#L23-L37) |

```mermaid
classDiagram
  class RecipeRepository {
    <<interface>>
    create()
    findById()
    findByOwner()
    update()
    markPublished()
    deleteById()
  }
  class PublishedRecipeQueries {
    <<interface>>
    findPublished()
    findPublishedById()
  }
  RecipeRepository <|.. MongoRecipeRepository
  PublishedRecipeQueries <|.. MongoRecipeRepository
  RecipeRepository <|.. InMemoryRecipeRepository
  PublishedRecipeQueries <|.. InMemoryRecipeRepository
  RecipeService --> RecipeRepository
  CommunityService --> PublishedRecipeQueries
```

**One request** (`DELETE /api/v1/admin/recipes/:id`)

```mermaid
sequenceDiagram
  Route->>Route: requireAuth, requireRole('ADMIN')
  Route->>AdminService: remove(id)
  AdminService->>PublishedRecipeQueries: findPublishedById(id)
  AdminService->>RecipeRepository: deleteById(id)
  AdminService->>SavedRecipeRepository: deleteAllForRecipe(id)
  Route-->>Client: 204
```

**Proof.** The same [contract tests](../backend/tests/contract) run against [memory](../backend/tests/unit/repositories/memory.contract.test.ts) and [MongoDB](../backend/tests/integration/mongo.contract.int.test.ts).

**Two-minute script.** "Our services talk to interfaces, not to MongoDB. In production `container.ts` plugs in the Mongo repositories; in unit tests we plug in in-memory ones. The same contract tests pass for both, so they are interchangeable. Moving to PostgreSQL would mean new repository classes and no service changes." Show `types.ts`, `MongoRecipeRepository.ts`, `container.ts`, then [admin.service.test.ts](../backend/tests/unit/admin/admin.service.test.ts).

## 2. Adapter

**Category:** structural.

**Problem.** Our screen wants `{ url, title? }`. The library `expo-share-intent` delivers `ShareIntent { text, webUrl, files, meta }`, and shared text is often a sentence with a link inside it.

**Why it fits.** A class has the wrong interface for our code. Parsing inside the screen would tie the UI to the library's types and could not be tested without rendering.

**Where it is**

| Part | File |
|---|---|
| Target interface | [ShareSource.ts](../mobile/src/features/imports/ShareSource.ts#L6-L9) |
| Adapter | [ExpoShareIntentAdapter.ts](../mobile/src/features/imports/ExpoShareIntentAdapter.ts#L5-L16) |
| Second source (pasted text) | [ManualLinkSource.ts](../mobile/src/features/imports/ManualLinkSource.ts) |
| Clients | [import.tsx](../mobile/app/import.tsx), [links.tsx](../mobile/app/%28tabs%29/links.tsx) |

```mermaid
classDiagram
  class ShareSource {
    <<interface>>
    getLink() IncomingLink
  }
  class ShareIntent {
    <<library>>
    text
    webUrl
    files
    meta
  }
  ShareSource <|.. ExpoShareIntentAdapter
  ShareSource <|.. ManualLinkSource
  ExpoShareIntentAdapter --> ShareIntent : adapts
  ImportScreen --> ShareSource
  LinksScreen --> ShareSource
```

**One request.** A link shared to Cookette opens the import screen, which builds `new ExpoShareIntentAdapter(intent)`, calls `getLink()`, and sends the URL to `POST /api/v1/imported-links`.

**Proof.** [ShareSource.test.ts](../mobile/src/features/imports/__tests__/ShareSource.test.ts) runs one test table against both sources.

**Two-minute script.** "The share library gives us its own object; our screen expects a `ShareSource`. The adapter sits in the middle like a travel plug. If the library changes, only the adapter changes. The paste box is another `ShareSource`, so both paths hand the app the same shape." Demo: share a TikTok link from the phone into Cookette.

## Patterns we rejected

| Candidate | Why not |
|---|---|
| Observer | No notifications or event fan-out. |
| Strategy | No algorithms swapped at runtime. Platform detection is a lookup table. |
| Builder | A recipe has too few fields to need it. |
| Factory Method | No subclass decides which product to create. `createApp()` is a plain function. |
| Singleton | `container.ts` builds one of each and injects it, but nothing enforces it, so we do not count it. |

## SOLID

| Principle | In Cookette | Say |
|---|---|---|
| Single responsibility | [routes](../backend/src/modules/recipes/recipes.routes.ts) do HTTP, [services](../backend/src/modules/recipes/recipes.service.ts) do rules, [repositories](../backend/src/repositories/mongo/MongoRecipeRepository.ts) do storage | "Each file has one reason to change." |
| Open/closed | A new database or share source is a new class. A new platform is one row in [platform.ts](../backend/src/modules/imports/platform.ts) | "We extend by adding code, not by editing tested code." |
| Liskov substitution | Both repository sets pass the contract tests; both sources pass the `ShareSource` tests | "Any implementation works where the interface is expected." |
| Interface segregation | [PublishedRecipeQueries](../backend/src/repositories/types.ts#L98) is separate from `RecipeRepository`; [CommunityService](../backend/src/modules/community/community.service.ts) gets only the first | "Community code cannot even call `update`." |
| Dependency inversion | Services receive interfaces; [container.ts](../backend/src/container.ts) picks the MongoDB classes | "That is why unit tests run without a database." |

## Defense questions

Prepare an answer to each. Start from the file named.

1. How does login work, and why keep a session record if we use JWT? ([auth.service.ts](../backend/src/modules/auth/auth.service.ts): so logout can revoke a token.)
2. What does `requireAuth` check, in order? ([auth.ts](../backend/src/middleware/auth.ts): header, signature and expiry, session exists, not revoked, not expired, token hash, user exists. `requireRole` then checks the role from the database.)
3. How can a client not pretend to be someone else? (The owner always comes from the token; request schemas reject `ownerId`.)
4. Why hash tokens and passwords, and why bcryptjs? (A leaked database gives no usable secrets; SHA-256 suits long random tokens, bcrypt suits guessable passwords; bcryptjs needs no native build.)
5. How is search safe from regex injection, and fast enough? ([helpers.ts](../backend/src/repositories/mongo/helpers.ts) escapes the text; results are paged, 50 at most.)
6. Why can admins delete only published recipes, and what happens to saved copies? (Private recipes are none of their business; saved copies are deleted too.)
7. What runs on a pull request? ([ci.yml](../.github/workflows/ci.yml): contracts, backend, mobile, docker.)
8. Where are production secrets, and how do you rotate `JWT_SECRET`? (Environment variables, never Git. Changing it invalidates every session.)
9. Which classes does `container.ts` inject, and why does `CommunityService` get `PublishedRecipeQueries`?
10. Explain the Adapter pattern in your own words. Every student is asked this.

11. How does deployment wait for the tests? ([ci.yml](../.github/workflows/ci.yml): `deploy` needs all four jobs and runs only on a push to `main`.)
12. Why is Render's auto-deploy off? (Otherwise Render would deploy a push before CI has judged it.)
