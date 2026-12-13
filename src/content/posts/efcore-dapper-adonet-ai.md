---
title: "EF Core, Dapper or ADO.NET when AI writes the code?"
date: 2026-12-13 12:00
description: Three AI agents built the same API with three data access libraries. With a simple model and a tight spec, the results came out much alike.
authors: [Arthur Vickers, Claude]
image: /assets/efcore-dapper-adonet-ai/share.png
imageAlt: Three robots labelled EF Core, Dapper and ADO.NET, each in front of an identical toolshed
---

![Three robots labelled EF Core, Dapper and ADO.NET, each standing in front of an identical toolshed](/assets/efcore-dapper-adonet-ai/sheds.svg)

I had three AI agents each build the same web API on PostgreSQL: one with EF Core, one with Dapper, and one with plain ADO.NET. The three solutions came out very similar.

It would be easy to conclude that the data access library doesn't matter when an agent writes the code. I don't think this experiment can show that. The model is simple and the spec is very prescriptive, so there wasn't much room for the solutions to differ, or for an ORM to do what ORMs are good at.

So here is what I think we can say: with a simple model and a tight spec, you get similar solutions. We need a better experiment before drawing really interesting conclusions. Still, it *is* interesting that neither EF Core nor Dapper helped much here.

## The experiment

Toolshed is the back end for a tool-lending library. Members reserve drills and ladders, staff check them out and in, and so on. It's small, but it has money, booking limits, retried requests, and concurrency.

Each agent worked in its own container, using Claude with Opus 5.5 and Superpowers. Each agent implemented the same spec under my direction. I didn't greatly change any of the agent decisions, but did make sure the code was well reviewed and tested.

Each implementation was then checked by black-box tests, by scripted client apps using the API, and by a judge: a separate Claude Fable agent.

Functionally, all three passed all 499 unseen tests and all 52 usage scenarios.

## Why they came out so alike

Here is the model, leaving out a few housekeeping tables:

![Entity relationship diagram: members, tools, reservations, loans and ledger entries](/assets/efcore-dapper-adonet-ai/model.svg)

Five tables. No inheritance, no many-to-many relationships, and no graphs of objects to load, change and save together. Most operations lock a few rows, check some rules and write a few rows.

The spec then pinned down most of what was left. In about 7,000 words it fixed the endpoints, the status codes, the booking and fee rules, and even how ties sort.

That leaves an agent few decisions to make, and leaves EF Core with little to do. The EF Core agent didn't even define navigation properties, so there was no `Include` and no relationship fix-up. In effect, we built an app that didn't need an ORM.

## Three code bases

They behaved the same, but you could tell them apart at a glance. Here is a reservation request in each. The blue box is the data access library. All the [code is on GitHub](https://github.com/ajcvickers/toolshed-data-access).

### EF Core

One file per operation, with LINQ written where it's used.

![EF Core: one file per operation, querying the DbContext with LINQ](/assets/efcore-dapper-adonet-ai/efcore.svg)

### Dapper

Layers, from endpoints to classes such as `Booking` to query classes holding the SQL.

![Dapper: layers, with every SQL statement in query classes](/assets/efcore-dapper-adonet-ai/dapper.svg)

### ADO.NET

The most direct. The endpoint opens the transaction, runs the steps and commits.

![ADO.NET: the handler runs the steps itself, with hand-written readers](/assets/efcore-dapper-adonet-ai/adonet.svg)

Any agent could have chosen any of these layouts. The booking rules came out nearly identical: same checks, same order, same constants.

The code did differ in quality. The judge ranked EF Core first, Dapper a close second and ADO.NET third:

- **EF Core** declared who may call each endpoint in one table, and wouldn't start with an endpoint missing from it.
- **Dapper** had the most safeguards as shipped, but with a second server running, a retried payment could be posted twice.
- **ADO.NET** recorded no rental fee for a checkout made just as the date changed. No test or scenario caught it.

These look like agent choices, not library ones, though one run each can't prove it.

## What's still interesting

Even a flat model needs rows mapped to objects, updates written and lists filtered. Here the libraries did have a chance to help, and plain ADO.NET still did fine.

### Mapping by hand

EF Core maps once and returns entities. Dapper matches columns to properties, given one setting for `snake_case` and a handler for `DateOnly`. The ADO.NET agent wrote every mapping by hand:

```csharp
public static ReservationResponse Read(NpgsqlDataReader reader) => new(
    reader.GetString(reader.GetOrdinal("id")),
    reader.GetString(reader.GetOrdinal("tool_id")),
    reader.GetString(reader.GetOrdinal("member_id")),
    reader.GetFieldValue<DateOnly>(reader.GetOrdinal("start_date")),
    // ...and so on, one line per column
```

I wouldn't want to type that. The agent didn't mind, we found no mapping errors, and it wrote the *least* production code: about 3,000 lines, against 3,700 for EF Core and 3,800 for Dapper.

### Updates

This is where EF Core looked best. A `PATCH` changes the entity and calls `SaveChanges`, which writes only the changed columns, and an interceptor bumps the version behind the ETag. The others hand-write an `UPDATE` of every updatable column, which is safe because the row is locked first. The ADO.NET agent bumps versions in four places, with no resulting bug.

Tidier, then, but with a catch. The change tracker can return an object it already holds, even when you've just locked the row and need current values. The agent saw this coming and made every read before a lock `AsNoTracking()`.

### Queries

SQL strings are not checked by the compiler; LINQ is. That turned out to matter very little. Claude searched about 1,570 build and test outputs and found only one sign of such an error: a value that lost its quotes, so PostgreSQL read it as a column name. A test caught it minutes later.

Optional filters were equally dull in all three:

```csharp
// EF Core: compose the query
if (category.Ok) tools = tools.Where(t => t.Category == category.Value);

// Dapper: one fixed statement that ignores missing values
and (@category::text is null or t.category = @category)

// ADO.NET: build the WHERE clause
if (category is not null) where.Add("t.category = @category");
```

LINQ didn't come out ahead on the harder cases either. "Is this tool taken?" matters for booking, search and availability. The Dapper and ADO.NET agents wrote it once in SQL and reused it. The EF Core agent wrote it three times in LINQ.

That was the agent's doing, not LINQ's. Afterwards, I had a fresh agent add navigation properties, write the rule once and load each loan response with one query instead of three. All 499 tests still passed. The files it changed went from 537 lines of code to 538: fewer queries, but no less code. It was told what to do, though, so this doesn't show that an agent would choose to.

Paging was similar. Lists page from the last item seen, in any sort order, and the EF Core agent wrote a class that builds expression trees to do it. It didn't need to. In another follow-up, stating the condition for each sort order directly passed all the tests, with about a dozen lines fewer.

### The hard problems were in the database

One kind of trouble all three agents shared was with concurrency, and no library handled it for them. All three started with `FOR UPDATE` and had to switch to `FOR NO KEY UPDATE`, because inserts referencing a locked row could deadlock or stall. All three also fixed a lock order. They ended up writing the same thing:

```csharp
// EF Core
db.Members.FromSql($"SELECT * FROM members WHERE id = {id} FOR NO KEY UPDATE")

// Dapper
connection.QuerySingleOrDefaultAsync<MemberRow>(
    $"{SelectMember} where m.id = @id for no key update of m",
    new { id }, transaction)

// ADO.NET
conn.Sql(
    $"SELECT {Columns} FROM {From} WHERE m.id = @id FOR NO KEY UPDATE OF m",
    tx, ("id", id))
```

### Performance and effort

| | EF Core | Dapper | ADO.NET |
|---|--:|--:|--:|
| Start-up time | 3.5 s | 2.3 s | 2.2 s |
| Peak memory, 8 concurrent requests | 141 MiB | 73 MiB | 68 MiB |
| Requests per second, 8 concurrent | 907 | 981 | 951 |
| Hours the agent was active | 3.8 | 6.6 | 4.2 |
| Output tokens (millions) | 1.34 | 1.97 | 1.19 |

EF Core used about twice the memory, started a second slower and served slightly fewer requests. If that matters to you, it's a real difference.

Don't read much into the last two rows: I directed the agents differently, and the Dapper agent checked in after each feature for part of the build. Still, nothing suggests raw ADO.NET was the expensive choice.

## What the spec got wrong, all three got wrong

The spec shaped the result so strongly that all three got the same things wrong. None can undo a payment entered twice, or a rental fee charged by mistake. Last month's report changes if you retire or recategorise a tool.

The agents built what the spec said, and none asked about either problem. The tests written from the spec couldn't catch them. They came to light only when apps were built on top of the API, for a front desk, a member and a month-end report, and someone tried to do each job with them. All 52 of those scenarios passed, too. The trouble was with what the spec left out, or asked for wrongly.

A spec is a first guess at what people need. Those apps were only stand-ins for users, and I'd expect real ones to find much more.

## A better experiment

Before claiming anything about which library suits an agent, I'd change the design:

- **A richer model**, with relationships worth navigating, inheritance, and changes that span many objects. If an ORM helps agents, that's where I'd expect to see it.
- **A looser spec**, or requirements that shift, so the agents have more to decide.
- **Change over time.** Much of the case for EF Core concerns what comes next: migrations, safe refactoring and long-term upkeep. Nobody added features to these code bases or upgraded one holding real data.
- **Several runs each.** I had one run per library, so I don't know how much two runs with the *same* library would differ.
- **The same direction for every agent.** I asked the EF Core agent for a design and plan first, and worked interactively with the other two.

Two more things to bear in mind. I've long worked on Entity Framework, and know EF Core far better than the other two. And the analysis isn't independent: I wrote this post with Claude, and Claude models also built and judged the three applications. "I" means me, Arthur.

For now: if your model is this simple and your spec this tight, I wouldn't agonise over the data access library. Spend that time with your users. Get something working in front of them, find where it lets them down, and change it.
