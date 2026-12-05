<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Event;

    class EventController extends Controller
    {
        /**
         * Display a listing of the resource.
         */
        public function index()
        {
            #Adding Event Model
            $events = Event::all();
            
            return response()->json($events, 200);
        }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        /*
        What this does:
            1. Validates the submitted event information.
            2. Creates a new event in MySQL.
            3. Returns the created event as JSON.
            4. Uses HTTP 201 Created.
        */
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'event_date' => 'required|date',
        ]);

        $event = Event::create($validated);

        return response()->json($event, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        /*
        What this does:
            1. Finds the event by ID.
            2. If not found, returns 404.
            3. If found, returns the event as JSON.
            4. Uses HTTP 200 OK.
        */
        $event = Event::findOrFail($id);

        return response()->json($event, 200);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        /*
        What this does:
            1. Updates an existing event.
            2. Validates the new data.
            3. Returns the updated event as JSON.
            4. Uses HTTP 200 OK.
        */
        $event = Event::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'event_date' => 'sometimes|required|date',
        ]);

        $event->update($validated);

        return response()->json($event, 200);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        /*
        What this does:
            1. Deletes an existing event.
            2. Returns a success message as JSON.
            3. Uses HTTP 200 OK.
        */
        $event = Event::findOrFail($id);

        $event->delete();

        return response()->json([
            'message' => 'Event deleted successfully'
        ], 200);
    }
}
