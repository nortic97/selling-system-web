import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GlobalLoader } from './shared/components/global-loader/global-loader';
import { ToastMessages } from './shared/components/toast-messages/toast-messages';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobalLoader, ToastMessages],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('selling-system-web');
}
