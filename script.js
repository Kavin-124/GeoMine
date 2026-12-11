'use strict';
const $ = id => document.getElementById(id);
let mode = 'login';
function switchMode(next) {
  mode = next;
  const register = mode === 'register';
  $('loginTab').setAttribute('aria-pressed', String(!register));
  $('registerTab').setAttribute('aria-pressed', String(register));
  $('registration').hidden = $('confirmation').hidden = !register;
  $('extras').hidden = $('social').hidden = register;
  for (const id of ['name','org','confirm']) $(id).required = register;
  $('password').minLength = register ? 8 : 1;
  $('password').autocomplete = register ? 'new-password' : 'current-password';
  $('password').value = $('confirm').value = '';
  $('password').type = 'password';
  $('show').textContent = 'Show'; $('show').setAttribute('aria-pressed','false');
  $('heading').textContent = register ? 'Create your account' : 'Welcome Back';
  $('subtitle').textContent = register ? 'Request access to GeoMine.' : 'Sign in to your GeoMine account.';
  $('submit').textContent = register ? 'Request access →' : 'Log In →';
  $('prompt').textContent = register ? 'Already have an account?' : "Don't have an account?";
  $('switch').textContent = register ? 'Log in here' : 'Register here';
  $('status').textContent = '';
}
$('loginTab').onclick = () => switchMode('login');
$('registerTab').onclick = () => switchMode('register');
$('switch').onclick = () => switchMode(mode === 'login' ? 'register' : 'login');
$('show').onclick = () => {const visible = $('password').type === 'password'; $('password').type = visible ? 'text' : 'password'; $('show').textContent = visible ? 'Hide' : 'Show'; $('show').setAttribute('aria-pressed',String(visible));};
$('auth').addEventListener('submit', e => {
  e.preventDefault();
  if(mode === 'register' && (!$('name').value.trim() || !$('org').value.trim())) { $('status').textContent = 'Enter a valid name and organization.'; return; }
  if(mode === 'register' && $('password').value !== $('confirm').value) { $('status').textContent = 'Passwords do not match.'; $('confirm').focus(); return; }
  $('status').textContent = 'Form validated. Authentication backend is not connected; no request was sent.';
});
$('forgot').onclick = () => $('status').textContent = 'Password recovery requires a connected authentication service.';
document.querySelectorAll('[data-provider]').forEach(button => button.onclick = () => $('status').textContent = button.dataset.provider + ' sign-in requires OAuth configuration.');
switchMode('login');
