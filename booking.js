
// Get HTML elements
const buttons = document.querySelectorAll('.add-service');
const cart = new Map();

const bookedAppointments = JSON.parse(
    localStorage.getItem('bookedAppointments') || '[]'
);

const date = document.getElementById('date');
const hourSelect = document.getElementById('time-hour');
const minuteSelect = document.getElementById('time-minute');
const form = document.getElementById('booking-form');
const confirmation = document.getElementById('confirmation');
const availableSlots = new Map();

// Business hours
const businessHours = {
    0: { open: '08:00', close: '18:00' }, // Sunday
    1: { open: '08:00', close: '18:00' }, // Monday
    2: { open: '08:00', close: '19:00' }, // Tuesday
    3: { open: '08:00', close: '19:00' }, // Wednesday
    4: { open: '08:00', close: '19:00' }, // Thursday
    5: { open: '08:00', close: '19:00' }, // Friday
    6: { open: '08:00', close: '19:00' }  // Saturday
};

// Appointment intervals in minutes
const timeInterval = 15;

// Prevent customers from selecting past dates
const today = new Date();

date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

// Update the appointment summary
function updateCart() {

    const list = document.getElementById('selected-services');

    list.replaceChildren();

    let price = 0;
    let duration = 0;

    for (const [button, service] of cart) {

        price += service.price;
        duration += service.duration;

        const li = document.createElement('li');
        const text = document.createElement('span');

        text.textContent = `${service.name} — $${service.price} (${service.duration} mins)`;

        // Create Remove button
        const remove = document.createElement('button');

        remove.type = 'button';
        remove.textContent = 'Remove';

        remove.setAttribute(
            'aria-label',
            `Remove ${service.name}`
        );

        remove.addEventListener('click', () => {
            toggleService(button);
        });

        li.append(text, remove);
        list.append(li);
    }

    // Update total price and duration
    document.getElementById('empty-cart').hidden =
        cart.size > 0;

    document.getElementById('total-price').textContent =
        price.toFixed(2);

    document.getElementById('total-duration').textContent =
        duration;

    confirmation.textContent = '';

    // Refresh appointment time options
    updateAvailableTimes();
}


// ========================================
// ADD OR REMOVE SERVICES
// ========================================

function toggleService(button) {

    if (cart.has(button)) {

        cart.delete(button);

    } else {

        const category = button.closest('.category')
            .querySelector('.category-title')
            .textContent.trim();

        const name = button.closest('details.services')
            .querySelector('strong')
            .textContent.trim();

        cart.set(button, {

            name: category === 'Threading'
                ? `${name} (Threading category)`
                : name,

            price: Number(button.dataset.price),

            duration: Number(button.dataset.duration),

            facial: category.startsWith('Facial')

        });
    }

    // Change button text when selected
    button.textContent = cart.has(button)
        ? '✓ Added — Remove'
        : '+ Add to Appointment';

    button.setAttribute(
        'aria-pressed',
        String(cart.has(button))
    );

    updateCart();
}

// Make all Add to Appointment buttons clickable
buttons.forEach(button => {

    button.addEventListener('click', () => {
        toggleService(button);
    });

});

// Clear old confirmation when form changes
form.addEventListener('input', () => {
    confirmation.textContent = '';
});


// ========================================
// TIME CONVERSION FUNCTIONS
// ========================================

// Convert appointment time into minutes
function timeToMinutes(time) {

    const [hours, minutes] = time.split(':').map(Number);

    return hours * 60 + minutes;
}

// Convert minutes into 24-hour time
function minutesToTime(minutes) {

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

// Display time in AM/PM format
function formatTime(minutes) {

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    const period = hours >= 12 ? 'PM' : 'AM';

    return `${hours % 12 || 12}:${String(mins).padStart(2, '0')} ${period}`;
}


// ========================================
// PREVENT DOUBLE BOOKINGS
// ========================================

function isTimeBooked(selectedDate, selectedTime, duration) {

    const start = timeToMinutes(selectedTime);
    const end = start + duration;

    return bookedAppointments.some(appointment => {

        if (appointment.date !== selectedDate) {
            return false;
        }

        const bookedStart = timeToMinutes(appointment.time);

        const bookedEnd =
            bookedStart + appointment.duration;

        return start < bookedEnd && end > bookedStart;

    });
}


// ========================================
// GENERATE AVAILABLE APPOINTMENT TIMES
// ========================================

function updateAvailableTimes() {

    const previousHour = hourSelect.value;
    const previousMinute = minuteSelect.value;

    hourSelect.replaceChildren(new Option('Select hour', ''));
    minuteSelect.replaceChildren(new Option('Select minutes', ''));
    hourSelect.disabled = true;
    minuteSelect.disabled = true;
    availableSlots.clear();

    // Require a selected service
    if (!cart.size) {

        hourSelect.options[0].textContent =
            'Please select a service first';

        return;
    }

    // Require an appointment date
    if (!date.value) {

        hourSelect.options[0].textContent =
            'Please select a date first';

        return;
    }

    const weekday = new Date(
        date.value + 'T12:00:00'
    ).getDay();

    // Facials are only available Sunday-Wednesday
    if (
        [...cart.values()].some(s => s.facial)
        && weekday > 3
    ) {

        hourSelect.options[0].textContent =
            'Facials unavailable on this day';

        return;
    }

    // Get business hours for the selected day
    const hours = businessHours[weekday];

    const opening = timeToMinutes(hours.open);
    const closing = timeToMinutes(hours.close);

    // Calculate total appointment duration
    const duration = [...cart.values()].reduce(
        (total, service) => total + service.duration, 0
    );

    let availableCount = 0;

    // Generate appointment options every 15 minutes
    for (
        let minutes = opening;
        minutes + duration <= closing;
        minutes += timeInterval
    ) {

        const time = minutesToTime(minutes);

        const option = document.createElement('option');

        option.value = time;
        option.textContent = formatTime(minutes);

        const appointmentDate = new Date(
            date.value + 'T' + time
        );

        // Disable past appointment times
        if (appointmentDate <= new Date()) {

            option.disabled = true;

            option.textContent += ' — Unavailable';

        // Disable previously booked appointment times
        } else if (
            isTimeBooked(date.value, time, duration)
        ) {

            option.disabled = true;

            option.textContent += ' — Booked';

        } else {

            availableCount++;
            const hour = Math.floor(minutes / 60);
            const minute = String(minutes % 60).padStart(2, '0');

            if (!availableSlots.has(hour)) {
                availableSlots.set(hour, []);
            }

            availableSlots.get(hour).push(minute);

        }

    }

    // Check if there are available appointments
    if (availableCount === 0) {

        hourSelect.options[0].textContent =
            'No available appointment times';

        return;
    }

    for (const hour of availableSlots.keys()) {
        const displayHour = hour % 12 || 12;
        const period = hour < 12 ? 'AM' : 'PM';

        hourSelect.append(
            new Option(`${displayHour} ${period}`, String(hour))
        );
    }

    hourSelect.disabled = false;

    if (availableSlots.has(Number(previousHour))) {
        hourSelect.value = previousHour;
        updateAvailableMinutes(previousMinute);
    }
}

function updateAvailableMinutes(previousMinute = '') {

    const minutes = availableSlots.get(Number(hourSelect.value));

    minuteSelect.replaceChildren(new Option('Select minutes', ''));

    if (!minutes) {
        minuteSelect.disabled = true;
        return;
    }

    for (const minute of minutes) {
        minuteSelect.append(new Option(minute, minute));
    }

    minuteSelect.disabled = false;

    if (minutes.includes(previousMinute)) {
        minuteSelect.value = previousMinute;
    }
}

// Refresh times when the customer changes the date
date.addEventListener('change', updateAvailableTimes);
hourSelect.addEventListener('change', () => updateAvailableMinutes());


// ========================================
// HANDLE APPOINTMENT SUBMISSION
// ========================================

form.addEventListener('submit', async event => {

    event.preventDefault();

    confirmation.style.color = '#ffb4b4';

    // Require at least one service
    if (!cart.size) {

        confirmation.textContent =
            'Please add at least one service.';

        return;
    }

    const selectedDate = date.value;
    const selectedTime = hourSelect.value && minuteSelect.value
        ? `${String(hourSelect.value).padStart(2, '0')}:${minuteSelect.value}`
        : '';
    const name = document.getElementById('name').value;

    // Require a date and time
    if (!selectedDate || !selectedTime) {

        confirmation.textContent =
            'Please select a date and time.';

        return;
    }

    // Prevent appointments in the past
    const appointmentDate = new Date(
        selectedDate + 'T' + selectedTime
    );

    if (appointmentDate <= new Date()) {

        confirmation.textContent =
            'Please select a future date and time.';

        return;
    }

    // Check the selected day of the week
    const weekday = new Date(
        selectedDate + 'T12:00:00'
    ).getDay();

    // Facials are only available Sunday-Wednesday
    if (
        [...cart.values()].some(s => s.facial)
        && weekday > 3
    ) {

        confirmation.textContent =
            'Facials are available Sunday through Wednesday.';

        return;
    }

    // Calculate total appointment duration
    const duration = [...cart.values()].reduce(
        (total, service) => total + service.duration, 0
    );

    const hour = Number(hourSelect.value);
    const minute = minuteSelect.value;
    const appointmentTime =
        `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
    // Prevent appointments outside business hours
    const hours = businessHours[weekday];

    const start = timeToMinutes(selectedTime);

    if (
        !hours ||
        start < timeToMinutes(hours.open) ||
        start + duration > timeToMinutes(hours.close) ||
        (start - timeToMinutes(hours.open)) % timeInterval !== 0
    ) {

        confirmation.textContent =
            'Please select a time within our business hours.';

        return;
    }

    // Prevent overlapping appointments
    if (isTimeBooked(selectedDate, selectedTime, duration)) {

        confirmation.textContent =
            'This time is already booked. Please select another time.';

        return;
    }

    // Get selected services
    const services = [...cart.values()]
        .map(s => s.name)
        .join(', ');

    const totalPrice = [...cart.values()].reduce(
        (total, service) => total + service.price, 0
    );

    document.getElementById('appointment-time').value = selectedTime;
    document.getElementById('booking-services').value = services;
    document.getElementById('booking-duration').value = String(duration);
    document.getElementById('booking-price').value = totalPrice.toFixed(2);

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    confirmation.style.color = '#f2f3f7';
    confirmation.textContent = 'Sending appointment request...';

    try {
        const response = await fetch(form.action, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams(new FormData(form)).toString()
        });

        if (!response.ok) {
            throw new Error(`Netlify form submission failed: ${response.status}`);
        }
    } catch (error) {
        console.error('Appointment request could not be sent.', error);
        confirmation.style.color = '#ffb4b4';
        confirmation.textContent =
            'Unable to send your appointment request. Please try again.';
        submitButton.disabled = false;
        return;
    }

    // Save the appointment time
    bookedAppointments.push({

        date: selectedDate,

        time: selectedTime,

        duration: duration

    });

    // Store appointments in the browser
    localStorage.setItem(
        'bookedAppointments',
        JSON.stringify(bookedAppointments)
    );

    // Refresh available appointment times
    updateAvailableTimes();

    // Display appointment confirmation
    confirmation.style.color = '#b7e4c7';

    confirmation.textContent =
        `Thank you, ${name}! Your selection: ${services}
        on ${date.value} at ${appointmentTime}.
        Demo only — no appointment has been booked.`;

    submitButton.disabled = false;
});


// ========================================
// INITIALIZE APPOINTMENT SUMMARY
// ========================================

updateCart();
