import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Background } from './background/background';
import { Home } from './home/home';
import { BackgroundService } from './background/background.service';
import { TranslationService } from './services/translation.service';
import { About } from './about/about';
import { Roadmap } from './roadmap/roadmap';
import { Contact } from './contact/contact';
import { Login } from './login/login';
import { Signin } from './signin/signin';
import { UserDashboard } from './user-dashboard/user-dashboard';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    Background,
    Home,
    About,
    Roadmap,
    Contact,
    Login,
    Signin,
    UserDashboard
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  isLoading = true;
  showIntro = false;
  showLogin = true;
  isLoggedIn = false;

  constructor(private backgroundService: BackgroundService, public translate: TranslationService) { }

  switchLanguage(lang: string) {
    this.translate.setLanguage(lang);
  }

  ngOnInit(): void {
    this.checkLogin();
    this.backgroundService.loadingComplete.subscribe(() => {
      this.finishLoading()
    });
  }

  scrollTo(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private finishLoading() {
    // kurze Verzögerung, um den Übergang zu glätten
    setTimeout(() => {
      this.isLoading = false;
      this.showIntro = true;

      // nach der Intro-Animation ausblenden
      setTimeout(() => {
        this.showIntro = false;

        document.body.classList.add('content-visible');
      }, 4000);
    }, 1500);
  }



  toggleSignIn() {
    this.showLogin = false;
  }

  toggleLogin() {
    this.showLogin = true;
  }

  checkLogin() {
    const token = localStorage.getItem('token');
    this.isLoggedIn = !!token;
  }
}