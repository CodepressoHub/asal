<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\DocumentController;
use App\Http\Controllers\Api\LearnController;
use App\Http\Controllers\Api\OrganisationController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('demo.block');
    Route::post('/auth/demo', [AuthController::class, 'demo']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::get('/config', fn () => ['demo' => (bool) config('demo.enabled')]);

Route::get('/certificates/{code}', [LearnController::class, 'verify'])->middleware('throttle:lookup');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/learn', [LearnController::class, 'show']);
    Route::post('/learn/complete', [LearnController::class, 'complete']);
    Route::post('/learn/certificate', [LearnController::class, 'certificate']);

    Route::get('/organisation', [OrganisationController::class, 'show']);
    Route::post('/sample-data', [OrganisationController::class, 'addSampleData'])->middleware('demo.block');
    Route::get('/members',[OrganisationController::class, 'members']);
    Route::post('/members', [OrganisationController::class, 'addMember'])->middleware('demo.block');

    Route::get('/me', [AuthController::class, 'me']);
    Route::patch('/me', [AuthController::class, 'updateProfile'])->middleware('demo.block');
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/documents', [DocumentController::class, 'index']);
    Route::post('/documents', [DocumentController::class, 'store'])->middleware(['demo.block', 'throttle:uploads']);
    Route::post('/documents/{document}/reprocess', [DocumentController::class, 'reprocess'])->middleware(['demo.block', 'throttle:uploads']);
    Route::get('/documents/{document}', [DocumentController::class, 'show']);
    Route::get('/documents/{document}/file', [DocumentController::class, 'file']);
    Route::patch('/documents/{document}/approval', [DocumentController::class, 'approval'])->middleware('demo.block');
    Route::post('/documents/{document}/request-approval', [DocumentController::class, 'requestApproval'])->middleware('demo.block');
    Route::delete('/documents/{document}', [DocumentController::class, 'destroy'])->middleware('demo.block');

    Route::get('/chats', [ChatController::class, 'index']);
    Route::delete('/chats', [ChatController::class, 'destroy'])->middleware('demo.block');
    Route::post('/questions', [ChatController::class, 'ask'])->middleware('throttle:questions');
});
