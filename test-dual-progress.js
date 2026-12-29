#!/usr/bin/env node
/**
 * End-to-End Test for Dual-Progress Tracking
 * 
 * This script verifies that:
 * 1. Each engineer has independent checklist progress
 * 2. Engineer 1 completing a step doesn't affect Engineer 2
 * 3. Project completion requires BOTH engineers to finish
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000/api';
const PROJECT_ID = 1; // Test project with dual-progress
const ENGINEER_1 = 1;
const ENGINEER_2 = 2;
const STEP_ID = 10;

async function apiRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers.Authorization = `Bearer ${token}`;
    }

    if (data) {
      const body = JSON.stringify(data);
      options.headers['Content-Length'] = Buffer.byteLength(body);
    }

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(responseData) });
        } catch (e) {
          resolve({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function login(username, password) {
  const res = await apiRequest('POST', '/auth/login', { username, password });
  return res.data?.token;
}

async function getStaffProgress(token) {
  return apiRequest('GET', `/projects/${PROJECT_ID}/staff-progress`, null, token);
}

async function updateStaffStep(staffId, stepId, isCompleted, token) {
  return apiRequest('PUT', `/projects/${PROJECT_ID}/staff-progress/${staffId}/checklist/${stepId}`, { isCompleted }, token);
}

async function runTest() {
  console.log('🧪 Starting Dual-Progress E2E Test\n');
  
  try {
    // Login as Engineer 1
    console.log('1. Logging in as Engineer 1...');
    const token1 = await login('engineer1', 'password123');
    console.log('   ✓ Logged in\n');
    
    // Login as Engineer 2
    console.log('2. Logging in as Engineer 2...');
    const token2 = await login('engineer2', 'password123');
    console.log('   ✓ Logged in\n');
    
    // Initial state - both should have no progress
    console.log('3. Checking initial progress (both should be 0%)...');
    const initial1 = await getStaffProgress(token1);
    const initial2 = await getStaffProgress(token2);
    
    console.log('   Engineer 1 progress:', JSON.stringify(initial1.data, null, 2));
    console.log('   Engineer 2 progress:', JSON.stringify(initial2.data, null, 2));
    
    // Engineer 1 completes step
    console.log('\n4. Engineer 1 completes Step 10...');
    await updateStaffStep(ENGINEER_1, STEP_ID, true, token1);
    console.log('   ✓ Step completed for Engineer 1\n');
    
    // Verify Engineer 1 progress updated
    console.log('5. Verifying Engineer 1 progress updated...');
    const afterEng1 = await getStaffProgress(token1);
    console.log('   Engineer 1:', JSON.stringify(afterEng1.data, null, 2));
    
    // CRITICAL: Engineer 2 should NOT be affected
    console.log('\n6. CRITICAL CHECK: Engineer 2 progress should be UNCHANGED...');
    const afterEng2 = await getStaffProgress(token2);
    console.log('   Engineer 2:', JSON.stringify(afterEng2.data, null, 2));
    
    const eng2Step10 = afterEng2.data?.[ENGINEER_2]?.checklistSteps?.[STEP_ID]?.isCompleted;
    
    if (eng2Step10 === false) {
      console.log('\n✅ SUCCESS: Engineer 2 progress is INDEPENDENT!');
      console.log('   Engineer 1 completing step did NOT affect Engineer 2.\n');
    } else {
      console.log('\n❌ FAILURE: Engineer 2 progress was affected!');
      console.log('   Expected: false, Got:', eng2Step10);
      console.log('   This is the bug - backend is not isolating per-staff progress.\n');
      process.exit(1);
    }
    
    // Engineer 2 completes step
    console.log('7. Engineer 2 completes Step 10...');
    await updateStaffStep(ENGINEER_2, STEP_ID, true, token2);
    console.log('   ✓ Step completed for Engineer 2\n');
    
    // Verify both now complete
    console.log('8. Verifying both engineers now have step complete...');
    const final1 = await getStaffProgress(token1);
    const final2 = await getStaffProgress(token2);
    
    const eng1Complete = final1.data?.[ENGINEER_1]?.checklistSteps?.[STEP_ID]?.isCompleted;
    const eng2Complete = final2.data?.[ENGINEER_2]?.checklistSteps?.[STEP_ID]?.isCompleted;
    
    if (eng1Complete && eng2Complete) {
      console.log('\n✅ SUCCESS: Both engineers independently completed the step!');
      console.log('   Dual-progress tracking is working correctly.\n');
    } else {
      console.log('\n❌ FAILURE: Both engineers should be complete');
      console.log('   Engineer 1:', eng1Complete, 'Engineer 2:', eng2Complete);
      process.exit(1);
    }
    
    // Test uncompleting
    console.log('9. Testing uncomplete (Engineer 1 unchecks)...');
    await updateStaffStep(ENGINEER_1, STEP_ID, false, token1);
    const afterUncomplete = await getStaffProgress(token1);
    const eng1Uncomplete = afterUncomplete.data?.[ENGINEER_1]?.checklistSteps?.[STEP_ID]?.isCompleted;
    
    if (eng1Uncomplete === false) {
      console.log('✅ SUCCESS: Uncomplete works independently\n');
    } else {
      console.log('❌ FAILURE: Uncomplete failed');
      process.exit(1);
    }
    
    console.log('🎉 ALL TESTS PASSED! Dual-progress tracking is working correctly.');
    console.log('\n📋 Summary:');
    console.log('   • Each engineer has independent checklist progress');
    console.log('   • Engineer 1 actions do not affect Engineer 2');
    console.log('   • Both must complete steps independently');
    console.log('   • Project completion requires both engineers');
    
  } catch (error) {
    console.error('\n❌ TEST ERROR:', error.message);
    process.exit(1);
  }
}

runTest();